# MEDORA HEALTHCARE ECOSYSTEM — MASTER REAL-WORLD UAT & FUNCTIONAL AUDIT REPORT

> **Audit Date:** 2026-12-04  
> **Workspace:** `s:\medora`  
> **Execution Method:** Live Headless Google Chrome via Playwright (`127.0.0.1` ephemeral HTTP server) + direct DataStore/handler edge-case invocation + binary `%PDF-1.4` payload inspection + synthetic 1,000 & 5,000-record volume tests + multi-tab concurrency tests.  
> **Project Protection:** Zero application code or workflow redesign changes were made to `s:\medora`; only existing Requirement Traceability Matrices were updated with verified UAT statuses.  
> **Multi-Agent Fallback Note:** Subagent spawning failed in this environment (`unknown model key MODEL_PLACEHOLDER_M525`), so the audit was executed methodically by the coordinating agent portal-by-portal per Global Instructions Section 2.6.

---

## Section A — Portal Inventory

### 1. Discovered Active Portals (4 Implemented; 7 Referenced/Missing)

| Portal Name | Authoritative Source | Entry Point | Supported Roles | Sidebar Items | Original Req Scope | Additional Post-Req Features | Auth Mechanism | Storage Namespace(s) | Duplicate / Deployment Copies |
|---|---|---|---|---:|---|---|---|---|---|
| **Nurse Portal** | [nurse-portal/](file:///s:/medora/nurse-portal/index.html) | [index.html](file:///s:/medora/nurse-portal/index.html) | Registered Nurse (`NUR-1024`), Charge Nurse (`NUR-1088` in Shift Handover prototype) | 11 (+ `patient-detail`, `shift-handover`) | No formal RTM (`README.md` lists 10 primary modules / 25 sub-workspaces; `CHANGELOG_AND_FEATURE_GUIDE.md` tracks `NUR-P1-019`–`028`) | Connected IPD Lab Flow ([nurse-lab-flow.js](file:///s:/medora/nurse-portal/js/nurse-lab-flow.js), [shared-lab-flow.js](file:///s:/medora/nurse-portal/js/shared-lab-flow.js)), Shift Handover ([shift-handover.js](file:///s:/medora/nurse-portal/js/shift-handover.js)), Leave & Holidays | Login-free demo (`sessionStorage` `"authenticated"`) | `medora_nurse_portal_data_v5`, `medora_shared_lab_orders_v1`, `medora_nurse_shift_handover_v1`, `medora_active_hospital`, `medora_nurse_online_status`, `medora_nurse_auth_session` | Root [s:/medora/](file:///s:/medora/index.html) (identical JS/HTML; `css/responsive.css` differs only in CRLF/LF length 2452 vs 2320 bytes), [nurse-portal-live/](file:///s:/medora/nurse-portal-live/index.html), `nurse-portal.zip`, `nurse-portal-live.zip`, `backups/medora-nurse-portal-backup-2026-12-02_1526.zip` |
| **Laboratory Portal** | [laboratory-portal/](file:///s:/medora/laboratory-portal/index.html) | [index.html](file:///s:/medora/laboratory-portal/index.html) | Pathologist (`LAB-2001`), Medical Lab Scientist (`LAB-2042`), Phlebotomy & Accessioning Tech (`LAB-2088`) | 11 | **27 modules** (`LAB-P1-001`–`027`), **199 individual requirements** ([REQUIREMENT_TRACEABILITY_MATRIX.md](file:///s:/medora/laboratory-portal/docs/REQUIREMENT_TRACEABILITY_MATRIX.md)) | `Help & Support`, `Leave & Holidays`, `Test Charges & Billing Integration`, Connected Lab UI ([connected-lab-ui.js](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js), [shared-lab-flow.js](file:///s:/medora/laboratory-portal/js/shared-lab-flow.js)) | Prototype split-screen login + 6-digit OTP MFA (`Skip MFA` demo button present) | `medora_lab_portal_data_v1`, `medora_shared_lab_orders_v1`, `medora_lab_auth_session`, `medora_lab_remember_identifier`, `medora_lab_availability_status` | None |
| **HR & Payroll Administrator Portal** | [hr-payroll-portal/](file:///s:/medora/hr-payroll-portal/index.html) | [index.html](file:///s:/medora/hr-payroll-portal/index.html) | HR & Payroll Admin (`HR-1001`) + configured `adminAccounts` | 15 | **10 modules** (`HR-P1-001`–`010`), **48 individual requirements** ([REQUIREMENT_TRACEABILITY_MATRIX.md](file:///s:/medora/hr-payroll-portal/REQUIREMENT_TRACEABILITY_MATRIX.md)) | Shared utilities (`Settings`, `Help & Support`, `PdfExport`), Self-Leave (`My Leave`), Centralized Docs, Register New Prof ID, Bank & Payment Details, Department-first Rostering, Bulk Payroll, plus 6 un-matrixed modules: Recruitment, Employment Mgmt, Compensation, Document Mgmt, ESS, Exit & Clearance | Prototype login + 6-digit OTP MFA | `medora_hr_payroll_datastore_v2`, `medora_hr_active_facility`, `medora_hr_auth_session`, `medora_hr_remember_identifier`, `medora_hr_online_status` | None |
| **Medical Director Portal** | [medical-director-portal/](file:///s:/medora/medical-director-portal/index.html) | [index.html](file:///s:/medora/medical-director-portal/index.html) | Medical Director (`MDIR-001`) + configured `directorAccounts` | 11 | **11 modules** (`MDIR-P1-001`–`011`), **41 individual requirements** ([REQUIREMENT_TRACEABILITY_MATRIX.md](file:///s:/medora/medical-director-portal/REQUIREMENT_TRACEABILITY_MATRIX.md)) | None beyond 11-module governance scope | Prototype login + **mandatory** 6-digit OTP MFA (no Skip MFA) | `medora_medical_director_datastore_v1`, `medora_medical_director_auth_session`, `medora_mdir_remember_identifier` | None |

### 2. Portals Referenced in Master Scope But Not Implemented (`NOT APPLICABLE`)

No standalone directories or entry points exist in `s:\medora` for: **Doctor Portal**, **Reception & Registration Portal**, **Imaging Portal (RIS/PACS)**, **Pharmacy Portal**, **Patient Portal**, **Billing & Finance Portal**, or **Hospital Administrator Portal**. Doctor/Patient/Billing interactions inside the 4 existing portals operate strictly via local seed data or simulated modal actions.

---

## Section B — Executive Summary

| Metric | Nurse | Laboratory | HR & Payroll | Medical Director | Cross-Portal / Scale | Total |
|---|---:|---:|---:|---:|---:|---:|
| **Portals Discovered / Tested** | 1 / 1 | 1 / 1 | 1 / 1 | 1 / 1 | — | **4 / 4** |
| **Sidebar Modules Discovered / Tested** | 11 / 11 | 11 / 11 | 15 / 15 | 11 / 11 | — | **48 / 48** |
| **Original Formal Requirements** | No formal RTM (`NUR-P1-019`–`028` guide) | 199 (27 modules) | 48 (10 modules) | 41 (11 modules) | — | **288 formally tracked** |
| **Additional Un-matrixed Modules / Enhancements** | 3 major (`SharedLabFlow`, `ShiftHandover`, `Leave`) | 4 (`Help`, `Leave`, `Billing`, `ConnectedLabUI`) | 10 (4 onboarding + 6 sidebar modules) | 0 | — | **17** |
| **Executed UAT Scenario Suites** | 15 | 9 | 9 | 6 | 4 | **43** |
| **PASS** | 4 | 6 | 5 | 4 | 0 | **19** |
| **FAIL** | 5 | 2 | 2 | 1 | 1 | **11** |
| **PARTIAL** | 6 | 1 | 2 | 1 | 2 | **12** |
| **BLOCKED** | 0 | 0 | 0 | 0 | 0 | **0** |
| **SIMULATED** | 0 | 0 | 0 | 0 | 1 | **1** |

**Key Headline Findings:**
1. **Six P0 Critical Issues** were reproduced live in headless Chrome:
   - **Lab Portal MFA Bypass (`LAB-UAT-001`)**: Entering **any** wrong 6-digit OTP (`000000`) logs into Pathologist workspace because [auth.js:280](file:///s:/medora/laboratory-portal/js/auth.js#L280) uses `&&` instead of `||`.
   - **Lab Portal Rejected Sample Reactivation (`LAB-UAT-005`)**: `moveSampleToTesting()` in [orders-samples.js:2650](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2650) does not guard against `status === "Rejected"`, silently flipping a rejected hemolyzed specimen (`SMP-8803`) back to `"Received"`.
   - **Nurse Portal No Auth / Logout (`NUR-UAT-001`)**: Login-free demo shell ([auth.js](file:///s:/medora/nurse-portal/js/auth.js)); clicking Sign Out leaves `sessionStorage` authenticated and charts exposed.
   - **Nurse Portal eMAR Safety Failures (`NUR-UAT-009`)**: Allergy contraindication checkbox (`medAllergyAckCheck`) is **pre-checked by default** ([clinical.js:1741](file:///s:/medora/nurse-portal/js/clinical.js#L1741)), 5-Rights checkboxes are disabled/pre-checked, duplicate `Given` administration succeeds repeatedly, and MAR succeeds on `Discharged` patients.
   - **HR Payroll Finalization Handler Bypass (`HR-UAT-005`)**: Calling `PayrollModule.finalizeRun(runId)` directly ([payroll.js:927](file:///s:/medora/hr-payroll-portal/js/payroll.js#L927)) bypasses the `run.status === "Approved"` check (only `confirmFinalize()` checks it).
   - **Multi-Tab Concurrent Lost Update (`XPORT-UAT-004`)**: Two open tabs share `localStorage` via unsynchronized `DataStore._cache`; saving an unrelated edit in Tab 2 silently reverts a leave approval committed in Tab 1.

---

## Section C — Portal-Wise Testing Results

### 1. Nurse Portal (`s:\medora\nurse-portal`)

| Scenario ID | Module | Ref | Role | Real-Life Situation | Expected Behavior | Actual Observed Behavior | Result | Severity | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `NUR-UAT-001` | Authentication & Session | Sec 8 | Nurse | Access portal and click Sign Out on shared ward workstation | Login gate required; logout clears session & blocks Back | Direct workspace access (`Sarah Johnson, NUR-1024`); Sign Out opens info modal; `sessionStorage` remains `"authenticated"` | **FAIL** | **P0** | `hasAuthGate=false`, `sessionVal="authenticated"` ([auth.js](file:///s:/medora/nurse-portal/js/auth.js)) |
| `NUR-UAT-002` | Facility Isolation | Sec 9 | Nurse | Switch City General, Medora Medical Center, St. Jude Medical Center | Isolated records per facility; valid data or clear empty state | City General: 12 pts / 12 tasks / 12 meds; Medora: 3 pts / 0 tasks / 0 meds; St. Jude: 0 pts | **PARTIAL** | P2 | `overlap12=[]`, `p3Count=0` |
| `NUR-UAT-003` | Facility Isolation (Direct URL) | Sec 9 | Nurse | Switched to Medora Medical Center, open `#patient-detail?id=PT-1001` (City General) | Block or warn cross-facility patient access | Full chart of `Rahul Sharma (City General Hospital)` rendered inside Medora Medical Center | **FAIL** | **P1** | `activeHosp="Medora Medical Center"`, `renderedName=true` |
| `NUR-UAT-004` | Dashboard & Shift Start | Sec 12 | Nurse | Arrive on shift; check caseload scoping & licence expiry gate | Caseload filter & expired licence / leave gate | 12 facility patients shown (0 assigned specifically to Sarah); no licence-expiry shift block | **PARTIAL** | P2 | `allFacilityPatients=12`, `assignedToSarah=0`, `expiredLicenseCheckExists=false` |
| `NUR-UAT-005` | Navigation & eMAR Access | Sec 10, 15 | Nurse | Navigate all 11 sidebar routes and `#medications` legacy route | All modules accessible; eMAR clearly discoverable | All 11 sidebar routes render; `#medications` routes to Tasks/Dashboard; no eMAR sidebar entry | **PARTIAL** | **P1** | `LEGACY_MAP["medications"] -> tasks-inpatient/tasks` ([navigation.js:37](file:///s:/medora/nurse-portal/js/navigation.js#L37)) |
| `NUR-UAT-006` | Patients & Clinical Records | Sec 13 | Nurse | Switch `PT-1001` → `PT-1002`; inspect restricted chart & discharged guard | No stale data; restricted chart masked; discharged locked | `staleRahulInPT1002=false`, `restrictedMasksContent=true`; seed has 0 `Discharged` patients | **PASS** | None | `PT-1002` masked (`Consent`/`Break-Glass`) |
| `NUR-UAT-007` | Vitals, Hardcoded Date & Critical Alert | Sec 14 | Nurse | Save blank vitals, submit critical vitals (`210/125, SpO2 84`), test draft | Blank blocked; real date used; critical alert persisted; draft in `localStorage` | Blank saved (`8→9` logs); timestamp hardcoded `2026-11-20`; `criticalAlerts` stayed `6→6` unless modal confirmed; draft saved to `sessionStorage` | **FAIL** | **P1** | `VIT-0895` `timestamp:"2026-11-20 01:15 PM"` ([clinical.js:817-892](file:///s:/medora/nurse-portal/js/clinical.js#L817-L892)) |
| `NUR-UAT-008` | Vitals Physiologic Validation | Sec 14 | Nurse | Submit negative BP (`-50`), `"abc"` diastolic, HR `9999`, SpO2 `150%` | Invalid / impossible numbers rejected | `handleSaveVitals` accepted invalid/negative inputs (`vitalsLog 10→11`) | **FAIL** | **P1** | `savedInvalid=true` ([clinical.js:819](file:///s:/medora/nurse-portal/js/clinical.js#L819)) |
| `NUR-UAT-009` | Medication Admin / eMAR | Sec 15 | Nurse | Administer `MED-302` (allergy warning), administer twice, administer to `Discharged` pt | Allergy unchecked by default; dup `Given` & discharged MAR blocked | `medAllergyAckCheck` pre-checked (`true`); 5-Rights disabled; duplicate `Given` succeeded (`activities 4→5→6`); discharged MAR succeeded | **FAIL** | **P0** | `MED-302`, `allergyPreChecked=true`, `duplicateAdminSucceeded=true`, `dischargedMedAdminSucceeded=true` ([clinical.js:1741,1894](file:///s:/medora/nurse-portal/js/clinical.js#L1741)) |
| `NUR-UAT-010` | Lab Orders (`NurseLabFlow`) | Sec 17 | Nurse | View IPD lab orders and initiate collection flow | IPD orders listed with barcode & collection workflow | 6 IPD orders rendered (`ORD-SH-1001`, `BC-1001-IPD`) | **PASS** | None | `NurseLabFlow` active with 6 IPD orders |
| `NUR-UAT-011` | Shift Handover (Scenarios A–L) | Sec 20 | Nurse / Charge | Escalate unassigned Night shift; split 6 pts (`NUR-1042` & `NUR-1031`); add post-submit critical alert; duplicate accept | Per-nurse split ack; post-submit alerts merged; dup accept blocked | Escalation, Charge Nurse gate, & clarification loop work; **HOWEVER** `NUR-1042` accepting advances all 6 pts (without `NUR-1031`), post-submit `CRIT-POST` missing from snapshot (`false`), and duplicate accept succeeds (`dupAckOk=true`) | **PARTIAL** | **P1** | `HO-4002`: `snapHasPostCrit=false`, `dupAckOk=true`, `PT-1004..1006` transferred without `NUR-1031` ack ([shift-handover.js:729](file:///s:/medora/nurse-portal/js/shift-handover.js#L729)) |
| `NUR-UAT-012` | Emergency Alerts & Audio | Sec 21 | Nurse | Mark all notifications read; test emergency audio toggle | Critical alerts stay unacknowledged; audio toggle functional | Critical alerts remained `3→3` unacked; `TasksModule.toggleEmergencyAudio()` is empty stub `{}` | **PARTIAL** | P2 | `unackedBefore=3, after=3`; `toggleEmergencyAudio() {}` ([tasks.js:9874](file:///s:/medora/nurse-portal/js/tasks.js#L9874)) |
| `NUR-UAT-013` | Consent & Global Search | Sec 22 | Nurse | Break-glass without reason; search restricted `PT-1002` in `Ctrl+K` | Break-glass w/o reason blocked; restricted diagnosis masked in search | Break-glass w/o reason blocked (`false`), **BUT** Global Search exposes `"Priya Patel (PT-1002) Room: 105-B • Post-MI Recovery / Sinus Tachycardia"` | **FAIL** | **P1** | `leaksDiagnosis=true` in `#searchDropdown` ([app.js:240](file:///s:/medora/nurse-portal/js/app.js#L240)) |
| `NUR-UAT-014` | RPM, Discharge, Leave & Audit | Sec 18,19,23,24 | Nurse | Check RPM provenance, discharge with pending tasks, excessive leave, password policy, audit log | RPM provenance clear; excessive leave & weak pass blocked; audit read-only | RPM has device+clinical entries (`14`); discharge with 1 pending task stayed `"In Preparation"`; excessive leave blocked; weak password (`123`) blocked; audit read-only | **PASS** | None | `pendingTasksForPt=1`, `afterStatus="In Preparation"`, `weakPassBlocked=true`, `auditReadOnly=true` |
| `NUR-UAT-015` | Runtime Stability | Sec 10, 11 | Nurse | Navigate all modules & modals | Zero uncaught JS exceptions | `pageErrors=0` (4 benign CDN/404 favicon resource errors) | **PASS** | None | `pageErrors=[]` |

### 2. Laboratory Portal (`s:\medora\laboratory-portal`)

| Scenario ID | Module | Ref | Role | Real-Life Situation | Expected Behavior | Actual Observed Behavior | Result | Severity | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `LAB-UAT-001` | Auth, MFA & Session | `LAB-P1-001`, Sec 8, 25 | Pathologist (`LAB-2001`) | Hash bypass, 6x wrong pass, wrong 6-digit OTP (`000000`), refresh during MFA, logout + Back | Hash blocked; lockout on 6x fail; wrong OTP `000000` rejected | Hash blocked (`true`); no lockout on 6x fail; **CRITICAL**: wrong OTP `000000` bypassed MFA (`wrongOtpBypassedMfa=true`) due to `&&` instead of `\|\|` at `auth.js:280` | **FAIL** | **P0** | [auth.js:280](file:///s:/medora/laboratory-portal/js/auth.js#L280), `wrongOtpBypassedMfa=true` |
| `LAB-UAT-002` | Facility Isolation | Sec 9 | Pathologist | Switch City General Lab ↔ Medora Central Diagnostics | Orders isolate cleanly per facility | Fac1: 7 orders, Fac2: 1 order, `overlap=[]` | **PASS** | None | `o1Count=7, o2Count=1, overlap=0` |
| `LAB-UAT-003` | Dashboard & Work Queue | `LAB-P1-003, 014` | Pathologist | Compare Dashboard KPIs vs DataStore counts | Exact live match | Orders=7, Pending=2, Received=1, InTesting=2, UnackedCrit=3 matched UI | **PASS** | None | `dashHasOrdersNum=true` |
| `LAB-UAT-004` | Order Mgmt & Billing | `LAB-P1-004, 019` | MLS / Pathologist | MLS cancel blocked; blank reject blocked; multi-test order price snapshot vs Catalogue edit; Billing read-only | Role & snapshot guards enforced; Billing read-only | `mlsCancelBlocked=true`, `afterBlankRej=true`, `ORD-2026-4118` snapshot preserved, `billingReadOnly=true` | **PASS** | None | `snapshotPreserved=true, billingReadOnly=true` |
| `LAB-UAT-005` | Sample Collection & Mgmt | `LAB-P1-005, 006` | Phlebotomy / MLS | Collect w/o 2-ID check; receive twice; reject hemolyzed `SMP-8803`; move rejected sample to testing | 2-ID blocks; dup receive blocked; rejected sample blocked from testing | 2-ID blocked (`true`); rejection created replacement `MED-2026-8817-RC`; **HOWEVER** duplicate receive logged (`dupReceivePrevented=false`) & `moveSampleToTesting('SMP-8803')` overwrote `"Rejected"` → `"Received"`! | **FAIL** | **P0** | [orders-samples.js:2617,2650](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2617); `afterMoveRejected="Received"` |
| `LAB-UAT-006` | Processing, QC Gates & Sign-Off | `LAB-P1-007..010` | Phleb / MLS / Path | Test 3 QC blocking states, Phleb QC override, `"abc"` result, critical dedup, MLS verify block, Pathologist return & sign-off | All QC & role gates enforced; correction history preserved | `qcGatesBlocked=true`, `qcPhleb="QC Failed"`, `qcMls="QC Passed"`, `abcBlocked=true`, `crits=3→3`, `mlsVerifyBlocked=true`, `corrHist=1`, `finalStatus="Verified & Published"`, `SIG-462387DD20703F6A` | **PASS** | None | `ORD-2026-4101` signed `SIG-462387DD20703F6A` |
| `LAB-UAT-007` | Critical Read-Back, PDF & Consent | `LAB-P1-010..013, 026` | Pathologist | Blank read-back blocked; parse `%PDF-1.4`; historical ranges preserved; restricted `PT-1002` masked | Valid PDF text; historical range intact; diagnosis masked | `blankReadBackBlocked=true`, PDF (`4535` bytes) contains patient/order/test/signer, `histRangePreserved=true`, `PT-1002` `maskedChip=true, leaksDiag=false` | **PASS** | None | `startsWithPdf14=true`, `hasPatientName=true`, `hasOrderId=true`, `hasSigner=true` |
| `LAB-UAT-008` | Inventory, 9 Ops Reports, Appts, Leave & Audit | `LAB-P1-017,018,020,022,023` + Leave | Pathologist | Run 9 ops reports; negative inventory qty; double-book appt slot; Leave UI; Critical alert lock; Audit chain | 9/9 reports accurate; neg qty & double-book blocked; audit read-only | 9/9 reports generated; `negQtyBlocked=true`; Leave rendered; `critLockedOn=true`; `auditReadOnly=true`; **HOWEVER** `apptDoubleBookBlocked=false` (allows double-booking same date+time) | **PARTIAL** | P2 | `apptDoubleBookBlocked=false`, `hashChainResult="verified"` |
| `LAB-UAT-009` | Runtime Stability | Sec 10, 11 | All Roles | Traverse all modules & modals | Zero uncaught JS errors | `pageErrors=0` | **PASS** | None | `pageErrors=[]` |

### 3. HR & Payroll Administrator Portal (`s:\medora\hr-payroll-portal`)

| Scenario ID | Module | Ref | Role | Real-Life Situation | Expected Behavior | Actual Observed Behavior | Result | Severity | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `HR-UAT-001` | Auth & MFA Security | `HR-P1-001`, Sec 8 | HR Admin (`HR-1001`) | Hash bypass, 6x wrong password, wrong OTP (`000000`), refresh during MFA, logout + Back | Hash blocked; lockout on 6x fail; wrong OTP blocked | `hashBypassBlocked=true`, `wrongOtpBlocked=true`, `refreshLoggedOut=true`, `backBlocked=true`; no failed-attempt lockout after 6x wrong passwords | **PARTIAL** | P2 | `wrongOtpBlocked=true` ([auth.js](file:///s:/medora/hr-payroll-portal/js/auth.js)) |
| `HR-UAT-002` | Facility Isolation & Dashboard | `HR-P1-002`, Sec 9, 44 | HR Admin | Switch Korle Bu Medora Clinic ↔ Kumasi Central Hospital | Staff & KPI counts isolate per facility | Korle Bu: 7 staff, 3 conflicts, `PR-2026-12`; Kumasi: 3 staff, 0 conflicts, `activeRun=null`, `overlap=0` | **PASS** | None | `s1Count=7, s2Count=3, overlap=[]` |
| `HR-UAT-003` | Recruitment, Docs, Licences & Bank | `HR-P1-003, 004`, Sec 45–51 | HR Admin | Verify Recruitment, Docs, Licences, and account masking | Recruitment/Docs functional; bank accounts masked | `maskedAcc="••••••••9012"`, `docsCount=3`, 2 candidates active | **PASS** | None | `maskAccountNumber` masks leading digits |
| `HR-UAT-004` | All 5 Compensation Models | `HR-P1-005`, Sec 50, 59 | Payroll Admin | Compute Monthly+Bonus (`5000+500-750`), Per-Hour (`35*160`), Per-Patient (`50*80`), Per-Consult (`75*120`), Combination (`6000+40*75+20*50+500`), negative bonus (`-500`) | Exact pesewa outputs (`4750, 5600, 4000, 9000, 10500`) & negative inputs clamped/rejected | All 5 models exact (`4750, 5600, 4000, 9000, 10500`), **BUT** `computeCompensation` returned `grossPay: -500` on negative bonus! | **PARTIAL** | **P1** | `r1..r5` exact; `rNeg={grossPay:-500,deductions:0,netPay:0}` ([data.js:1428](file:///s:/medora/hr-payroll-portal/js/data.js#L1428)) |
| `HR-UAT-005` | Payroll Gates, CSV & Payslip PDF | `HR-P1-005`, Sec 59, 60 | Payroll Admin | Test `finalizeRun()` without approval, post-approval `updateEntry` invalidation, CSV errors, `%PDF-1.4` payslip, unverified bank exclusion | Finalization blocked w/o approval; edit invalidates approval; CSV errors caught; PDF valid | `confirmFinalize` blocked (`true`), **HOWEVER** direct `finalizeRun()` bypassed approval gate (`true`)! `updateEntry` invalidated approval (`Approved → In Preparation`); CSV caught all 3 errors; Payslip PDF contains `GHS 1,546.35`; Payment export excluded 4 unverified bank records; no mid-month proration or post-finalization adjustment workflow | **FAIL** | **P0** | [payroll.js:927](file:///s:/medora/hr-payroll-portal/js/payroll.js#L927), `directFinalizeBypassedApproval=true` |
| `HR-UAT-006` | Attendance, Rostering & Leave | `HR-P1-006..009` | HR Admin | Test GPS+Biometric dedup, insufficient balance, overlapping leave (`2027-07-02..04` vs `01..03`), HR self-leave block | Deduped; insuff & overlap blocked; self-approve blocked | `insuffBlocked=true`, `selfApproveBlocked=true`, `conflictsCount=3`, **HOWEVER** `submitLeaveRequest` allowed overlapping leave (`leaveOverlapOk=true`) | **FAIL** | **P1** | `leave1=true, leaveOverlapOk=true` ([rostering-attendance-leave.js](file:///s:/medora/hr-payroll-portal/js/rostering-attendance-leave.js)) |
| `HR-UAT-007` | 1,000-Employee Payroll Scale | Sec 59 (20), 95 | Payroll Admin | Generate 1,000 synthetic staff across 8 depts & 5 models; run `calculateAllEntries` across pagination | All 1,000 calculated without freeze | `1000/1000` calculated in `60 ms` (`totalGross=200000, totalNet=169000`); Staff Directory render `3 ms` | **PASS** | None | `calculatedEntries=1000, tCalcAllMs=60` |
| `HR-UAT-008` | ESS, Exit & HR Reports | `HR-P1-010`, Sec 61–63 | HR / Employee | Render ESS, Exit & Clearance, and run 4 HR reports | All modules & reports render cleanly | ESS, Exit, and 4 HR reports computed cleanly | **PASS** | None | `essLen=1491, exitLen=1491` |
| `HR-UAT-009` | Runtime Stability | Sec 10, 11 | All Roles | Full workflow & 1,000-employee run | Zero uncaught JS errors | `pageErrors=0` | **PASS** | None | `pageErrors=[]` |

### 4. Medical Director Portal (`s:\medora\medical-director-portal`)

| Scenario ID | Module | Ref | Role | Real-Life Situation | Expected Behavior | Actual Observed Behavior | Result | Severity | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `MDIR-UAT-001` | Auth & Mandatory MFA | `MDIR-P1-001`, Sec 8 | Medical Director (`MDIR-001`) | Pre-auth handler call, wrong pass, mandatory MFA (no skip), wrong OTP (`000000`), `mfaVerified:false` spoof, logout + Back | All bypasses blocked; mandatory MFA enforced | Pre-auth mutation blocked; `hasSkipMfa=false`; wrong OTP rejected; `mfaVerified:false` blocked; logout blocks Back | **PASS** | None | [auth.js](file:///s:/medora/medical-director-portal/js/auth.js), [data.js:1270](file:///s:/medora/medical-director-portal/js/data.js#L1270) |
| `MDIR-UAT-002` | Governance Dashboard & Facility Isolation | `MDIR-P1-002`, Sec 9, 64 | Medical Director | Navigate 11 modules; switch Accra ↔ Kumasi facilities | Dashboard KPIs filter by selected facility | All 11 modules render, **BUT** `getDashboardCounts()` returned identical counts for Accra & Kumasi (`3, 2, 3, 3...`) — no facility filter applied! | **FAIL** | **P1** | [data.js:1356-1399](file:///s:/medora/medical-director-portal/js/data.js#L1356-L1399) |
| `MDIR-UAT-003` | Clinical Approvals, Policies & Audits | `MDIR-P1-003..005` | Medical Director | Test blank reject, no-sig approve, post-approval revision, dup approve, draft policy publish, read-only audit | Unsafe actions blocked; dup approve blocked | Blank reject, no-sig approve, draft policy publish, direct draft approve, and source audit mutation all blocked; `revStatus="Re-Review Required"`; **P2**: duplicate `Approve` overwrote snapshot (`dupAppAllowed=true`) | **PARTIAL** | P2 | `dupAppAllowed=true` ([data.js:1404](file:///s:/medora/medical-director-portal/js/data.js#L1404)) |
| `MDIR-UAT-004` | Exceptional Access & Incident CAPA | `MDIR-P1-006, 007` | Medical Director | Test `<8` char reason, 1st approval inactive, same-person 2nd approval block, expiry, immutable incident, CAPA != closure, premature closure block | Dual approval, expiry, immutability & closure gates enforced | All 7 access gates (`shortBlocked`, `inactiveAfter1st`, `sameApproverBlocked`, `expiredNow`) & incident gates (`mutIncBlocked`, `notAutoClosed`, `earlyCloseBlocked`) passed | **PASS** | None | [data.js:1735-2028](file:///s:/medora/medical-director-portal/js/data.js#L1735-L2028) |
| `MDIR-UAT-005` | Depts, Zero-Denom KPIs, Reports & Settings | `MDIR-P1-008..011` | Medical Director | Check 9 depts, `0/0` KPI, regulatory reports, `%PDF-1.4` export, locked critical safety alerts | `0/0` returns `N/A`; PDF valid; critical alerts locked ON | 9 depts; `0/0` returns `"N/A (Invalid/Zero Denominator)"`; `%PDF-1.4` (`4159` bytes); `criticalSafety` locked `true` | **PASS** | None | `zeroKpi.valid=false`, `pdfStarts14=true`, `critStayLocked=true` |
| `MDIR-UAT-006` | Runtime Stability | Sec 10, 11 | Medical Director | Traverse all 11 modules in headless Chrome | Zero uncaught JS errors | `pageErrors=0` | **PASS** | None | `pageErrors=[]` |

### 5. Cross-Portal, Large-Scale & Concurrency (`XPORT-UAT-001`..`004`)

| Scenario ID | Module | Ref | Role | Real-Life Situation | Expected Behavior | Actual Observed Behavior | Result | Severity | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `XPORT-UAT-001` | Nurse ↔ Lab Connected Flow | Sec 85, 86 | Nurse & Lab | Nurse orders Sepsis protocol (`ORD-SH-1019`) → Lab processes & enters critical Lactate → Nurse views | Order ID & state sync across portals | Synced across tabs via `medora_shared_lab_orders_v1`; **HOWEVER** Lab's main LIS `DataStore.getOrders()` has `inMainLabDataStore=false` (two separate order arrays) | **PARTIAL** | P2 | `ORD-SH-1019` (`BC-1019-IPD`) in `SharedLabFlow`, absent from `DataStore.getOrders()` |
| `XPORT-UAT-002` | Ecosystem Cross-Portal Sync | Sec 84, 87–94 | All Roles | Check HR leave/licences/roster, Nurse consent/alerts, Lab criticals, MDIR governance sync | Connected propagation or explicit simulation | All 4 portals run in isolated `localStorage` keys; Nurse Shift Handover uses static `PROTOTYPE_ROSTER_SLOTS`; HR/Nurse/Lab leaves & MDIR incidents do not sync | **SIMULATED** | **P1** | Separate namespaces: `medora_nurse_portal_data_v5`, `medora_lab_portal_data_v1`, `medora_hr_payroll_datastore_v2`, `medora_medical_director_datastore_v1` |
| `XPORT-UAT-003` | 5,000-Employee Scale & Storage | Sec 95 | HR Admin | Insert 5,000 synthetic staff, serialize to `localStorage`, filter | Responsive & within storage limits | `5,000` staff = `1341 KB` (`16 ms` write, `1 ms` filter); adding payroll entries/payslips/Base64 docs at 5K scale will exceed ~5MB browser `localStorage` quota | **PARTIAL** | **P1** | `payloadKB=1341` for staff records alone |
| `XPORT-UAT-004` | Multi-Tab Concurrent Edit | Sec 96 | 2 HR Admins | Tab 1 approves leave `LV-7QHWS`; Tab 2 concurrently saves unrelated staff edit | Tab 1 approval preserved | **LOST UPDATE**: Tab 2 wrote stale `DataStore._cache` over `localStorage`, reverting `LV-7QHWS` back to `"Pending"` | **FAIL** | **P0** | `tab1Set="Approved"`, `tab2CachedStatus="Pending"`, `finalPersistedStatus="Pending"` |

---

## Section D — Critical Safety & High-Severity Issues (P0 & P1)

### P0 — Critical Defects

1. **[P0] Laboratory Portal MFA Bypass (`LAB-UAT-001`)**
   - **What happened:** In [laboratory-portal/js/auth.js:280](file:///s:/medora/laboratory-portal/js/auth.js#L280), `handleMfaVerify` checks `if (entered !== user.mfaDemoCode && entered.length !== 6)`. Any 6-digit string (`000000`) satisfies `entered.length === 6`, bypassing MFA for Pathologist (`LAB-2001`) and MLS (`LAB-2042`).
   - **Operational impact:** Unauthorized users with stolen/guessed passwords bypass MFA and gain Pathologist digital sign-off authority.
   - **Reproduction:** Sign in as `hannah.sterling` / `LabDir#2026` → enter `000000` → click Verify OTP & Sign In → workspace opens.
   - **Recommended correction:** Change `&&` to `||` (`if (entered !== user.mfaDemoCode || entered.length !== 6)`).
   - **Regression test:** Assert `000000` is rejected with error and workspace stays hidden.

2. **[P0] Laboratory Portal Rejected Specimen Reactivated into Testing (`LAB-UAT-005`)**
   - **What happened:** In [laboratory-portal/js/orders-samples.js:2650-2675](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2650-L2675), `moveSampleToTesting(sampleId)` does not check `sample.status === "Rejected"`. Calling it on rejected specimen `SMP-8803` (hemolyzed) overwrote `status` from `"Rejected"` back to `"Received"` and queued it for testing.
   - **Operational impact:** Compromised/hemolyzed/mislabeled specimens can be tested and produce false patient results.
   - **Recommended correction:** Guard `if (sample.status === "Rejected") { App.showToast(...); return; }` in both `moveSampleToTesting()` and `markSampleReceived()` (plus block duplicate receipt when already `Received`).
   - **Regression test:** Reject sample → call `moveSampleToTesting(id)` & `markSampleReceived(id)` → verify status stays `"Rejected"`.

3. **[P0] Nurse Portal eMAR Pre-Checked Allergy Warning, Duplicate Administration & Discharged MAR (`NUR-UAT-009`)**
   - **What happened:** In [nurse-portal/js/clinical.js:1741](file:///s:/medora/nurse-portal/js/clinical.js#L1741), `#medAllergyAckCheck` renders `checked` by default; 5-Rights checkboxes (`1785–1789`) are `checked disabled`; `confirmMedAdmin()` (`1894`) permits re-administering an already-`Given` medication (`MED-302`) repeatedly and permits MAR on `Discharged` patients.
   - **Operational impact:** Severe patient safety risk: missed allergy contraindication check, double dosing, and post-discharge medication errors.
   - **Recommended correction:** Uncheck `medAllergyAckCheck` by default; require active confirmation of 5-Rights / patient wristband verification; block `confirmMedAdmin` when `m.status === "Given"` or patient `status === "Discharged"`; add `Held` & partial-dose workflows.
   - **Regression test:** Open allergy-flagged MAR → confirm blocked until checkbox clicked → administer once → second `Given` attempt blocked; set patient `Discharged` → MAR blocked.

4. **[P0] Nurse Portal Has No Authentication, Session Lock, or Logout (`NUR-UAT-001`)**
   - **What happened:** [nurse-portal/js/auth.js](file:///s:/medora/nurse-portal/js/auth.js) unconditionally sets `medora_nurse_auth_session = "authenticated"`; clicking Sign Out displays a static modal without clearing session or hiding patient charts.
   - **Operational impact:** Any person approaching an unattended ward workstation has full access to clinical records, eMAR, and Break-Glass overrides.
   - **Recommended correction:** Implement role-based login, real session termination on Sign Out, and idle workstation lock (matching Lab/HR/Medical Director prototype auth patterns for demo, and server-side SSO/RBAC for production).

5. **[P0] HR Payroll `finalizeRun()` Handler Bypasses Mandatory Approval Gate (`HR-UAT-005`)**
   - **What happened:** `confirmFinalize(runId)` checks `run.status === "Approved"`, but `finalizeRun(runId)` ([hr-payroll-portal/js/payroll.js:927](file:///s:/medora/hr-payroll-portal/js/payroll.js#L927)) only checks `run.status !== "Finalized"`. Calling `finalizeRun` directly locks an unapproved `In Preparation` run and generates payslips.
   - **Operational impact:** Unapproved or unreviewed payroll obligations can be permanently locked.
   - **Recommended correction:** Enforce `if (run.status !== "Approved") return false;` inside `finalizeRun()` itself.

6. **[P0] Multi-Tab Concurrent `localStorage` Lost-Update Race (`XPORT-UAT-004`)**
   - **What happened:** All 4 portals cache state in `DataStore._cache`. When Tab 1 saves an approved leave (`LV-7QHWS`) and Tab 2 saves an unrelated staff edit, Tab 2 overwrites the entire JSON key with its stale `_cache`, silently reverting `LV-7QHWS` to `"Pending"`.
   - **Operational impact:** Concurrent hospital staff silently lose approvals, clinical records, and roster updates.
   - **Recommended correction:** Add `window.addEventListener("storage", ...)` cache invalidation + optimistic revision checks in prototype, and migrate to transactional backend APIs for production.

### P1 — High-Severity Issues

7. **[P1] Nurse Vitals Hardcoded Date, Missing Required-Field & Physiologic Bounds Validation (`NUR-UAT-007`, `008`)** — `ClinicalModule.handleSaveVitals()` ([clinical.js:817-892](file:///s:/medora/nurse-portal/js/clinical.js#L817-L892)) hardcodes `'2026-11-20'` as the measurement date, saves blank (`NaN`) or negative (`-50`) / impossible (`SpO2 150%`, `HR 9999`) values, stores drafts in `sessionStorage` (lost on tab close), and does not auto-create persistent `criticalAlerts` without modal confirmation.
8. **[P1] Nurse Global Search (`Ctrl+K`) Leaks Restricted Patient Diagnosis (`NUR-UAT-013`)** — Searching `Priya Patel` (`PT-1002`, `consentRestricted: true`) displays `"Post-MI Recovery / Sinus Tachycardia"` in `#searchDropdown` ([app.js:240](file:///s:/medora/nurse-portal/js/app.js#L240)).
9. **[P1] Nurse Direct URL `#patient-detail?id=...` Bypasses Facility Isolation (`NUR-UAT-003`)** — Opening a City General patient while switched to Medora Medical Center renders the chart ([patients.js:254](file:///s:/medora/nurse-portal/js/patients.js#L254)).
10. **[P1] Nurse eMAR Not Reachable from Primary Sidebar (`NUR-UAT-005`)** — `#medications` legacy route redirects to Tasks ([navigation.js:37](file:///s:/medora/nurse-portal/js/navigation.js#L37)); Lab Orders replaced Medication & Laboratory in the sidebar, leaving eMAR buried inside Dashboard snapshot / Patient Detail tab.
11. **[P1] Nurse Shift Handover Split Acceptance, Stale Snapshot & Duplicate Accept (`NUR-UAT-011`)** — In [shift-handover.js:729](file:///s:/medora/nurse-portal/js/shift-handover.js#L729), Nurse A accepting a split handover advances Nurse B's patients too without Nurse B's review; post-submit critical alerts (`CRIT-POST`) do not surface in the snapshot; duplicate acceptance is allowed.
12. **[P1] HR Overlapping Leave Requests Allowed (`HR-UAT-006`)** — `submitLeaveRequest()` accepts overlapping date ranges (`2027-07-02..04` over `07-01..03`) for the same staff member, double-deducting leave balance.
13. **[P1] HR `DataStore.computeCompensation()` Allows Negative Bonus/Inputs (`HR-UAT-004`)** — Passing negative bonus (`-500`) returns `grossPay: -500` ([data.js:1428](file:///s:/medora/hr-payroll-portal/js/data.js#L1428)).
14. **[P1] Medical Director `getDashboardCounts()` Not Filtered by Active Facility (`MDIR-UAT-002`)** — Switching Accra ↔ Kumasi yields identical dashboard KPIs ([data.js:1356](file:///s:/medora/medical-director-portal/js/data.js#L1356)).
15. **[P1] Cross-Portal Isolation & 5K `localStorage` Ceiling (`XPORT-UAT-002`, `003`)** — HR, Nurse, Lab, and Medical Director use isolated stores (except `SharedLabFlow`); 5,000 staff alone use `1.31 MB` before payroll/payslips/documents, risking `QuotaExceededError`.

---

## Section E — Missing Real-Life Scenarios & Business Gaps

1. **Missing Ecosystem Portals (Outside Current Scope):** Doctor, Reception/Registration, Pharmacy, Imaging (RIS/PACS), Patient, Billing & Finance, and Hospital Admin portals do not exist; cross-portal patient journeys (Sec 85) cannot run end-to-end across those roles.
2. **Unspecified HR Payroll Policies (Product Owner Decision Needed):**
   - Mid-month joiner / mid-month resignation salary proration formula (`HR-UAT-005`).
   - Statutory overtime multiplier rules vs flat hourly rate.
   - Post-finalization payroll correction / retroactive adjustment credit/debit note workflow.
   - Ghanaian statutory PAYE tax & SSNIT Tier 1/2/3 tables (current rates are clearly labeled prototype percentages).
3. **Nurse Portal Operational Gaps:**
   - **Original/Documented Behavior Defect:** `ShiftHandoverModule` does not revalidate patient ward transfer/discharge between submission and acceptance (`Sec 20 Scenario I`), nor escalate delayed acceptance (`Scenario K`).
   - **Clinical Safety Concern:** No structured `Held` status or partial dose entry or two-nurse co-signature workflow in eMAR; no barcode scanner match check in eMAR.
   - **Missing RTM:** Nurse Portal lacks a formal `REQUIREMENT_TRACEABILITY_MATRIX.md` unlike Lab, HR, and Medical Director portals.
4. **HR Portal Un-Matrixed Modules:** 6 implemented sidebar modules (`Recruitment`, `Employment`, `Compensation`, `Documents`, `ESS`, `Exit & Clearance`) are not yet reflected in the original 48-requirement table.

---

## Section F — Cross-Portal Integration Matrix

| Sending Portal | Receiving Portal | Information Exchanged | Trigger Event | Expected Sync | Actual Observed Sync | Status | Missing Dependency |
|---|---|---|---|---|---|---|---|
| **Nurse** | **Laboratory** | IPD Lab Order, Patient/Ward ID, Barcode, Collection status | Nurse initiates order / collects specimen (`SharedLabFlow`) | Order appears in Lab Connected Queue | Synced via `medora_shared_lab_orders_v1` in `connected-lab-ui.js`; **NOT** in Lab main `DataStore.getOrders()` | **PARTIAL** | Unify `SharedLabFlow` with `DataStore.labOrders` |
| **Laboratory** | **Nurse** | Processing status, Critical flag, Verified result | Lab enters/submits/verifies in `SharedLabFlow` | Nurse sees updated status & results | Synced via `SharedLabFlow` (`ORD-SH-1019` updated to `Awaiting Verification`) | **PARTIAL** | Same unification needed with main LIS `TestingResultsModule` |
| **HR & Payroll** | **Nurse** | Duty roster shifts, approved leave, expired licences | HR publishes roster / approves leave / licence expires | Nurse Shift Handover & Shift Start reflect real roster/status | **Not synced** — Nurse `ShiftHandoverModule` uses hardcoded `PROTOTYPE_STAFF` & `PROTOTYPE_ROSTER_SLOTS` | **SIMULATED** | Shared Staff/Roster/Licence backend API |
| **Nurse / Lab** | **HR & Payroll** | Employee self-service leave requests (`Settings -> Leave`) | Nurse or Lab Tech applies for leave | Request appears in HR Leave Management queue | **Not synced** — Nurse & Lab store leave locally in their own `DataStore` | **SIMULATED** | Shared Leave & Approval API |
| **Nurse** | **Laboratory** | Patient consent restrictions & withdrawal | Patient revokes diagnosis/RPM consent | Lab masks newly restricted patient data | **Not synced** — Lab reads `medora_lab_portal_data_v1` independently | **SIMULATED** | Central Consent & MPI Service |
| **Nurse / Lab** | **Medical Director** | Critical safety alerts, clinical incidents, approvals | Serious incident or unacked critical escalation | Appears in Medical Director Governance Dashboard | **Not synced** — Medical Director uses static seed in `medora_medical_director_datastore_v1` | **SIMULATED** | Central Governance & Incident Event Bus |

---

## Section G — Large-Scale Testing Results

| Portal / Test | Synthetic Volume | Operations Measured | Measured Timing / Size | Observed Result & Limitations |
|---|---:|---|---|---|
| **HR Payroll (`HR-UAT-007`)** | **1,000** employees (8 depts, 5 comp models) | Employee generation; `calculateAllEntries` across pagination; Staff Directory render | Gen: `1 ms` \| `Calculate All`: **`60 ms`** (`1000/1000` calculated, Total Net `GHS 169,000`) \| Directory render: `3 ms` | **PASS** — `Calculate All` computes all pages, not just visible rows; UI remained responsive. |
| **HR Volume & Quota (`XPORT-UAT-003`)** | **5,000** employees | JSON serialization, `localStorage.setItem`, full-array search/filter | Payload: **`1,341 KB` (`1.31 MB`)** \| Write: `16 ms` \| Filter (`5,002` matches): `1 ms` | **PARTIAL (P1)** — Staff metadata fits in 1.31 MB, but adding 5,000 payroll entries + payslips + Base64 documents (~1 MB/doc) will exceed standard ~5 MB browser `localStorage` quota (`QuotaExceededError`). |

---

## Section H — UI/UX Issues

1. **Nurse eMAR Buried in Navigation (`NUR-UAT-005`):** Sidebar item was renamed to `Lab Orders` and `#medications` routes to Tasks, forcing ward nurses to hunt inside Dashboard snapshots or individual patient charts to administer scheduled medications.
2. **Nurse Audio Toggle Empty Stub (`NUR-UAT-012`):** `TasksModule.toggleEmergencyAudio()` is an empty `{}` function, giving no feedback if clicked.
3. **Nurse Empty Third Facility (`NUR-UAT-002`):** `St. Jude Medical Center` appears in the header switcher with 0 patients/tasks/meds, showing blank dashboards without setup guidance.
4. **Nurse Pre-Checked / Disabled Safety Controls (`NUR-UAT-009`):** Pre-checking `medAllergyAckCheck` and disabling all 5-Rights checkboxes encourages alert fatigue and click-through confirmation.
5. **Lab & HR Repeated Data Entry Across Disconnected Prototypes:** Connected Lab UI (`connected-lab-ui.js`) sits alongside `orders-samples.js` / `testing-results.js` with separate order tables, which can confuse lab staff as to which queue holds IPD vs OPD orders.
6. **Lab Duplicate Appointment Slot Booking (`LAB-UAT-008`):** Scheduling modal lets staff book two patients into the exact same date/time slot without conflict warning.

---

## Section I — Prioritized Correction Backlog

| Issue ID | Portal | Module | Scenario ID | Severity | Defect / Gap | Recommended Correction | Related Files | Acceptance Criteria | Priority |
|---|---|---|---|---|---|---|---|---|---|
| `DEF-001` | Laboratory | Auth (`LAB-P1-001`) | `LAB-UAT-001` | **P0** | Wrong 6-digit OTP (`000000`) bypasses MFA | Change `&&` to `\|\|` at `auth.js:280` | [auth.js](file:///s:/medora/laboratory-portal/js/auth.js#L280) | Any OTP != `mfaDemoCode` rejected | **Immediate (Sprint 1)** |
| `DEF-002` | Laboratory | Sample Mgmt (`LAB-P1-006`) | `LAB-UAT-005` | **P0** | `moveSampleToTesting` reverts `Rejected` sample to `Received`; dup receive allowed | Block `moveSampleToTesting` & `markSampleReceived` if `Rejected` or already `Received` | [orders-samples.js](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2617-L2675) | Rejected sample permanently stays `Rejected` | **Immediate (Sprint 1)** |
| `DEF-003` | Nurse | eMAR | `NUR-UAT-009` | **P0** | Allergy checkbox pre-checked; 5-Rights disabled; dup `Given` & discharged MAR allowed | Uncheck allergy ack; require active verification; block dup `Given` & `Discharged` MAR | [clinical.js](file:///s:/medora/nurse-portal/js/clinical.js#L1741-L1935) | Dup `Given` & discharged MAR blocked; allergy requires click | **Immediate (Sprint 1)** |
| `DEF-004` | HR & Payroll | Payroll (`HR-P1-005`) | `HR-UAT-005` | **P0** | `finalizeRun()` handler lacks `run.status === "Approved"` check | Add `if (run.status !== "Approved") return false;` inside `finalizeRun()` | [payroll.js](file:///s:/medora/hr-payroll-portal/js/payroll.js#L927) | Direct & UI finalization both require `Approved` | **Immediate (Sprint 1)** |
| `DEF-005` | Nurse | Auth / Session | `NUR-UAT-001` | **P0** | No login gate or real logout | Add role auth gate & session clearing (prototype now, SSO for prod) | [auth.js](file:///s:/medora/nurse-portal/js/auth.js) | Logged-out state hides charts & blocks Back | **Immediate (Sprint 1)** |
| `DEF-006` | All Portals | Persistence | `XPORT-UAT-004` | **P0** | Multi-tab `DataStore._cache` causes silent lost updates | Add `storage` event cache invalidation + backend migration plan | `*/js/data.js` | Tab 2 does not overwrite Tab 1's committed save | **Sprint 1 (Proto) / Prod** |
| `DEF-007` | Nurse | Vitals | `NUR-UAT-007, 008` | **P1** | Hardcoded `2026-11-20` date; accepts blank/negative/impossible vitals; `sessionStorage` draft | Use live date, validate physiologic ranges & required fields, persist drafts in `localStorage` | [clinical.js](file:///s:/medora/nurse-portal/js/clinical.js#L817-L928) | Invalid/blank vitals rejected; live date stamped | **Sprint 1** |
| `DEF-008` | Nurse | Global Search / Consent | `NUR-UAT-013` | **P1** | `Ctrl+K` Global Search exposes restricted `PT-1002` diagnosis | Apply `DataStore` consent mask before rendering search results | [app.js](file:///s:/medora/nurse-portal/js/app.js#L240) | Restricted diagnosis replaced with `[Consent Restricted]` | **Sprint 1** |
| `DEF-009` | Nurse | Facility Isolation | `NUR-UAT-003` | **P1** | Direct `#patient-detail?id=...` bypasses active facility | Validate `patient.hospital === DataStore.getActiveHospital()` in `renderDetail` | [patients.js](file:///s:/medora/nurse-portal/js/patients.js#L254) | Cross-facility direct URL blocked with warning | **Sprint 1** |
| `DEF-010` | Nurse | Shift Handover | `NUR-UAT-011` | **P1** | Split handover advances all pts on single nurse ack; stale post-submit snapshot; dup ack | Track per-receiver acks; merge live alerts/meds; block dup ack | [shift-handover.js](file:///s:/medora/nurse-portal/js/shift-handover.js#L729) | Split handover waits for each assigned nurse | **Sprint 2** |
| `DEF-011` | Nurse | Navigation / MAR | `NUR-UAT-005` | **P1** | eMAR hidden from sidebar & `#medications` redirects to Tasks | Expose eMAR cleanly (e.g. under Clinical Care or Medication & Lab) | [navigation.js](file:///s:/medora/nurse-portal/js/navigation.js#L37) | Nurses reach eMAR in 1–2 clicks from sidebar | **Sprint 2** |
| `DEF-012` | HR & Payroll | Leave (`HR-P1-009`) | `HR-UAT-006` | **P1** | Overlapping leave requests accepted & double-deduct balance | Check existing `Pending`/`Approved` date overlap in `submitLeaveRequest` | [rostering-attendance-leave.js](file:///s:/medora/hr-payroll-portal/js/rostering-attendance-leave.js) | Overlapping dates rejected with clear error | **Sprint 1** |
| `DEF-013` | HR & Payroll | Comp (`HR-P1-005`) | `HR-UAT-004` | **P1** | `computeCompensation()` allows negative bonus/inputs | Clamp/reject `< 0` salary/bonus/count inputs in `computeCompensation` | [data.js](file:///s:/medora/hr-payroll-portal/js/data.js#L1428) | Negative inputs return error or clamp to 0 | **Sprint 1** |
| `DEF-014` | Medical Dir. | Dashboard (`MDIR-P1-002`) | `MDIR-UAT-002` | **P1** | `getDashboardCounts()` ignores `getActiveFacility()` | Filter governance collections by active facility | [data.js](file:///s:/medora/medical-director-portal/js/data.js#L1356) | Accra vs Kumasi show distinct facility metrics | **Sprint 1** |
| `DEF-015` | Lab / HR / MDir | Auth / Appts / Approvals / Audio | `LAB-001,008`, `HR-001`, `MDIR-003`, `NUR-012` | **P2** | No failed-login lockout (Lab/HR); Lab double-book appt allowed; MDir dup approval overwrites snapshot; Nurse empty audio stub | Add 5-attempt lockout, slot conflict check, dup-approval guard, clean audio toggle | Respective `auth.js`, `orders-samples.js`, `data.js`, `tasks.js` | Each edge case handled cleanly | **Sprint 2** |
| `DEF-016` | Ecosystem | Architecture / Sync | `XPORT-UAT-001,002,003` | **P1** | Isolated `localStorage` namespaces, 5MB quota limit, dual Lab order arrays | Unified backend REST/WebSocket API + DB + WORM audit store | Ecosystem-wide | Single source of truth across all portals | **Production Phase** |

---

## Section J — Final Readiness Assessment

| Readiness Dimension | Rating | Evidence-Backed Assessment |
|---|---|---|
| **Demonstration Readiness** | **Ready with Caveats** | Rich UI, smooth navigation, realistic workflows, and zero uncaught page errors across all 4 portals; must avoid demonstrating wrong-OTP bypass (`LAB-UAT-001`) or rejected-sample reactivation (`LAB-UAT-005`). |
| **Functional Prototype Readiness** | **Conditional (Needs P0/P1 Fixes)** | Core Lab QC/verification, HR 5-model math & 1,000-employee bulk payroll, Nurse Shift Handover, and Medical Director Dual-Approval/CAPA gates work well, but 6 P0 defects (`auth.js:280`, `moveSampleToTesting`, `eMAR`, `finalizeRun`, Nurse auth, multi-tab cache) must be patched first. |
| **Clinical Workflow Safety (Prototype)** | **Not Safe Until P0 Fixes Applied** | Nurse eMAR pre-checked allergy + duplicate `Given`, Nurse vitals accepting `-50`/`NaN` with hardcoded `2026-11-20`, Nurse Global Search leaking restricted diagnosis, and Lab reactivating rejected specimens are direct clinical safety hazards. |
| **Cross-Portal Integration Readiness** | **Partial / Simulated** | Only Nurse ↔ Lab (`SharedLabFlow`) synchronizes across tabs on the same origin (and remains separate from Lab's main LIS `DataStore`). HR, Nurse, Lab, and Medical Director do **not** share live MPI, Consent, Roster, Leave, or Incident state. 7 ecosystem portals do not yet exist. |
| **Large-Volume Handling** | **Frontend Fast / Storage Bounded** | In-memory UI + `Calculate All` for 1,000 employees executes in `60 ms`. However, single-blob `localStorage` persistence (~5 MB limit) cannot sustain 5,000 employees with payroll history, payslips, and uploaded documents. |
| **Privacy & Access-Control Readiness** | **Prototype Only — Not Compliant** | Client-side `sessionStorage`/`localStorage` can be inspected or edited in DevTools (`LAB-2001` spoofing), Nurse Portal has no login, Nurse `Ctrl+K` leaks restricted diagnosis, and audit hash chains live in editable browser storage. |
| **Production Deployment Readiness** | **NOT READY** | Requires backend authentication/RBAC/SSO, server-side database with ACID transactions, WORM audit logging, HL7/FHIR/LIS/PACS integrations, legally validated statutory payroll/tax rules, and resolution of all P0/P1 defects above. |


---
---

# PART II — REAL-LIFE USER TASK SIMULATION, UI/UX TESTING & WORKFLOW SIMPLIFICATION

> **Audit Date:** 2026-12-04  
> **Scope:** UI/UX Task Execution & Workflow Simplification across all 4 implemented portals (`Nurse`, `Laboratory`, `HR & Payroll`, `Medical Director`) — **75 real-life user tasks** (`NUR-T01`–`18`, `LAB-T01`–`20`, `HR-T01`–`24`, `MD-T01`–`13`).  
> **Architecture Constraint Honored:** Evaluated strictly within the existing HTML5 / CSS3 / Vanilla JS / `localStorage` / `sessionStorage` prototype architecture. Separate portal DataStores are treated as expected prototype boundaries, not UI/UX failures. Zero source code modifications were made; all recommendations await owner approval.

---

## 1. Executive Task Simulation Summary

| Portal | Modules Evaluated | Tasks Attempted | Completed | Completed with Difficulty | Partially Completed | Failed | Feature Missing | Not Tested |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **Nurse Portal** | 11 (+ Shift Handover, Patient Detail) | 18 (`NUR-T01`–`T18`) | 8 (`T06, T08, T09, T10, T11, T13, T14, T15`) | 6 (`T01, T02, T03, T04, T05, T12`) | 4 (`T07, T16, T17, T18`) | 0 | 0 | 0 |
| **Laboratory Portal** | 11 (27 modules) | 20 (`LAB-T01`–`T20`) | 17 (`T01`–`T03`, `T07`–`T20`) | 3 (`LAB-T04, T05, T06`) | 0 | 0 | 0 | 0 |
| **HR & Payroll Portal** | 15 | 24 (`HR-T01`–`T24`) | 9 (`HR-T01, T10`–`T13, T21`–`T24`) | 15 (`HR-T02`–`T09, T14`–`T20`) | 0 | 0 | 0 | 0 |
| **Medical Director Portal** | 11 | 13 (`MD-T01`–`T13`) | 13 (`MD-T01`–`T13`) | 0 | 0 | 0 | 0 | 0 |
| **Total Ecosystem** | **48 sidebar modules** | **75 individual tasks** | **47** | **24** | **4** | **0** | **0** | **0** |

*Note: Exact pre-remediation task classification totals across all 75 tasks: **47 Completed, 24 Completed with Difficulty, 4 Partially Completed, 0 Failed, 0 Feature Missing** (`47+24+4=75`).*

*(Note: Individual sub-tasks inside grouped Playwright runs share the measured workflow path where the UI shares the exact modal/tab flow; **Doctor, Reception, Imaging, Pharmacy, Patient, Billing, and Hospital Admin** portals are `NOT APPLICABLE` because they do not exist in `s:\medora`.)*

---

## 2. Master Workflow Simplification Matrix (All 75 Tasks)

| Portal | Task ID | Task Summary | Current Observed Workflow | Cur. Clicks | Cur. Screens | Primary UX / Safety Problem | Proposed Simplified Workflow | Est. Clicks | Est. Screens | Required Validations to Preserve | Priority |
|---|---|---|---|---:|---:|---|---|---|---|---|---|
| **Nurse** | `NUR-T01` | Start Today's Shift | Dashboard (5 KPIs) → Bell → Tasks → Handover → Clinical Care | 4 | 4 | No Meds Due, Vitals Due, Shift Status, or Incoming Handover on Dashboard; `PT-1002` diagnosis leaked | Dashboard → Today's Priority Queue (Tasks + Meds + Vitals + Handover) → Direct Action | 2 (est.) | 1 (est.) | Critical alerts banner, consent masking, active facility filter | **High** |
| **Nurse** | `NUR-T02` | Receive Incoming Handover | Dashboard → Tasks & Inpatient → Shift Handover → Incoming → Review → Accept | 5 | 3 | No Dashboard alert for pending handover; split handover advances all pts on 1st nurse ack | Dashboard Incoming Handover Banner → Review Patients/Clarify → Accept Own Patients | 3 (est.) | 2 (est.) | 3 explicit ack checkboxes, Charge Nurse gate, live alert merge | **High** |
| **Nurse** | `NUR-T03` | Review Newly Assigned Patient | Dashboard → Patients → Click Row → Review Tabs | 4 | 3 | No "Newly Assigned" highlight on Dashboard; nurse must manually hunt patient list | Dashboard New Assignments Card → Patient Summary (Overview + Allergies + Consent) | 2 (est.) | 2 (est.) | Patient 2-ID header, allergy banner, consent masking | **High** |
| **Nurse** | `NUR-T04` | Complete Initial Assessment | Patient Detail → Back to Patients → Assessment Tab → Re-select Patient → Save | 7 | 5 | Detached from Patient Detail; forces leaving chart & re-selecting patient | Patient Summary → Start Assessment (pre-filled context) → Save | 3 (est.) | 2 (est.) | Required clinical assessment sections & audit attribution | **High** |
| **Nurse** | `NUR-T05` | Record Patient Vitals | Dashboard → Clinical Care → Select Patient → Fill 12–15 fields → Save | 5 | 3 | Re-selects patient; 12+ fields ungrouped; hardcoded `2026-11-20` date & no bounds check | Today's Tasks → Record Vitals (auto-selected patient, 6 core + expandable extras) → Save | 3 (est.) | 2 (est.) | Physiologic bounds validation, live timestamp, critical alert trigger | **High** |
| **Nurse** | `NUR-T06` | Complete Today's Tasks | Dashboard → Tasks & Inpatient → Filter → Open Task Modal → Complete | 5 | 2 | 47 visible buttons on Tasks screen; routine tasks not grouped by priority/patient | Dashboard Today's Work → Execute Task / Record Exception (Refused/Equip) | 3 (est.) | 1 (est.) | Checklist steps, exception reason, timestamped actor log | **Medium** |
| **Nurse** | `NUR-T07` | Administer Scheduled Med (eMAR) | Dashboard → Patient "Start" → eMAR Tab → Give Dose (repeated per patient!) | 6 | 3 | No sidebar or Dashboard entry for eMAR; pre-checked allergy & dup `Given` allowed (`P0`) | Dashboard Medications Due → Ward Med Round Queue → Verify & Confirm | 3 (est.) | 2 (est.) | Unchecked allergy ack, active 5-Rights, no dup `Given`, no discharged MAR | **Critical** |
| **Nurse** | `NUR-T08` | Complete Doctor Orders | Dashboard → Tasks & Inpatient → Doctor Orders Tab → Open → Follow | 5 | 3 | STAT orders buried inside Tasks sub-tab; separated from Meds & Labs | Dashboard Urgent Orders → Open Order (context preserved) → Record Outcome | 3 (est.) | 2 (est.) | Order acknowledgment, co-signature/timestamp, audit entry | **Medium** |
| **Nurse** | `NUR-T09` | Handle Laboratory Orders | Sidebar Lab Orders → Collect Modal → Label Modal → Handover Tab → Send | 6 | 4 | 5 header buttons clutter workspace; handover requires switching to separate tab | Lab Order → Collect & Print Barcode → Direct "Send to Lab" Prompt → Track/View | 3 (est.) | 2 (est.) | 2-ID verification, consent check, tube/barcode link, recollection path | **Medium** |
| **Nurse** | `NUR-T10` | Follow Patient Care Plan | Sidebar Care Plans → Select Plan → Open Interventions → Complete | 5 | 3 | Routine care activity requires navigating into full Care Plan hierarchy | Patient Summary / Today's Work → Inline Care Activity Check-off | 3 (est.) | 2 (est.) | Clinician-approved plan immutability, goal progress calculation | **Medium** |
| **Nurse** | `NUR-T11` | Review RPM & Monitoring | Sidebar Care Plans → RPM Tab → Filter Patient → Inspect / Escalate | 5 | 3 | Disconnected from alert triage; historical telemetry dense | RPM Alert / Patient Summary → Review Provenance & Drift → Record Follow-up | 3 (est.) | 2 (est.) | `Device-Sourced` vs `Clinically-Verified` provenance badges | **Medium** |
| **Nurse** | `NUR-T12` | Handle Critical Patient Alerts | Alert Banner / Sidebar Critical Alerts → Acknowledge / Escalate | 3 | 2 | Dashboard banner 1-click ack skips clinical note; empty `toggleEmergencyAudio()` stub | Global Alert Banner → Review Patient + Mandatory Action Note → Escalate/Ack | 2 (est.) | 1 (est.) | Read != Acknowledge != Clinical Resolution; mandatory action note | **High** |
| **Nurse** | `NUR-T13` | Manage Patient Consent | Locked Chart → Consent Mgmt → Request Access / Break-Glass | 4 | 3 | `Ctrl+K` Global Search & Dashboard expose `PT-1002` restricted diagnosis | Locked Field → Inline Request Access / Separate Emergency Break-Glass | 2 (est.) | 1 (est.) | Break-glass reason required, expiry, supervisor alert, global masking | **High** |
| **Nurse** | `NUR-T14` | Provide Patient Education | Care Plans → Education Tab → Select Patient → Select Material → Save | 5 | 3 | Separated from Discharge Prep & Patient Detail | Patient Education Task / Discharge → Pre-selected Patient & Language → Record | 3 (est.) | 2 (est.) | Language match, teach-back confirmation, decline tracking | **Medium** |
| **Nurse** | `NUR-T15` | Prepare Transfer / Discharge | Tasks & Inpatient → Discharge Tab → Select Case → Toggle Checklist | 4 | 2 | Education & pending tasks split across tabs | Discharge Task → Unified Readiness View (Tasks + Meds + Teaching) → Complete Prep | 3 (est.) | 1 (est.) | Block nurse self-authorizing clinical discharge, show pending tasks | **Medium** |
| **Nurse** | `NUR-T16` | Outgoing Shift Handover | Tasks → Shift Handover → Shift → Nurse → Select Pts → Notes → Submit | 9 | 3 | Manual per-patient expansion; split receiver bug & stale post-submit alerts | End Shift → Pre-loaded Caseload → Confirm Receiver(s) & Exception Notes → Submit | 4 (est.) | 2 (est.) | Roster eligibility, Charge Nurse escalation/review, no silent alert clearing | **High** |
| **Nurse** | `NUR-T17` | Apply for Personal Leave | Profile Pill → Leave & Holidays → Apply → Fill → Submit | 4 | 2 | Clean flow; relief nurse selector lacks live shift-conflict preview | Profile / My Leave → Apply (auto-filled balance & conflict preview) → Submit | 3 (est.) | 1 (est.) | Balance deduction only on HR approval, overlap prevention | **Medium** |
| **Nurse** | `NUR-T18` | End Working Day / Sign Out | Profile Pill → Sign Out (Info Modal Only) | 2 | 1 | No real logout (`P0`); no end-of-shift unfinished task/handover check | End Shift → Unfinished Work & Handover Summary → Real Sign Out | 3 (est.) | 2 (est.) | Session termination, Back-button protection, handover check | **High** |
| **Lab** | `LAB-T01` | Start Laboratory Shift | Login (+MFA) → Dashboard (4 KPIs + Pipeline + Queue + Connected Panel) | 3 | 1 | Dashboard visually crowded (30+ buttons, duplicate Connected Lab UI table) | Login (+MFA) → Role-Filtered Primary Queue → Next Action | 2 (est.) | 1 (est.) | Role-based queue sort & MFA (`auth.js:280` P0 fix!) | **Medium** |
| **Lab** | `LAB-T02` | Accept New Order | Dashboard / Orders & Queue → Accept Order | 2 | 2 | Accepting leaves user on list instead of opening Order Workspace | New Order → Accept & Auto-Open Order Workspace | 2 (est.) | 1 (est.) | Role check, audit entry, facility scope | **Medium** |
| **Lab** | `LAB-T03` | Review Charges & Print Order | Orders → Click Order Drawer → Inspect Billing → Print | 3 | 2 | Connected Lab UI & main Orders duplicate tables (54 buttons on page) | Order Workspace → Inline Read-Only Charges + Optional Print → Collect | 2 (est.) | 1 (est.) | Read-only billing, historical price snapshot, non-blocking unpaid emergency | **Medium** |
| **Lab** | `LAB-T04` | Collect Sample | Order → Collect (or Sidebar Samples 3-step wizard) → 2-ID → Confirm → Print | 5 | 2 | 11-field collection form shows optional courier/notes flatly; label modal separates Receive | Order Workspace → Collect (2-ID + pre-filled tube) → Confirm & Print | 3 (est.) | 1 (est.) | Mandatory 2-ID verification, consent check, unique barcode | **High** |
| **Lab** | `LAB-T05` | Receive Sample | Samples → Sample Management Tab → Receive → Send to Processing | 4 | 2 | Duplicate receive allowed (`markSampleReceived`); barcode scan could jump directly | Sample Management / Scan → Confirm Receipt → Start Processing CTA | 2 (est.) | 1 (est.) | Prevent duplicate receipt, block uncollected processing | **High** |
| **Lab** | `LAB-T06` | Reject & Recollect Sample | Sample Management → Reject Modal → Reason + Details → Collect Replacement | 5 | 2 | `moveSampleToTesting` reverts `Rejected` sample back to `Received` (`P0`) | Sample Details → Reject & Auto-Queue Replacement → Collect Replacement | 3 (est.) | 2 (est.) | Mandatory rejection reason, preserve rejected history, block testing (`P0`) | **Critical** |
| **Lab** | `LAB-T07` | Process Sample & QC | Testing & Results → Processing → Assign/Start → QC Clearance | 4 | 2 | Multiple status/QC buttons on each row; easier with single primary stage button | Processing Queue → Start Run → Complete QC → Auto-link Enter Results | 3 (est.) | 1 (est.) | Strict QC gate (`Not Started`/`Pending`/`Failed` block Complete/Submit/Publish) | **Medium** |
| **Lab** | `LAB-T08` | Enter Results | Processing → Result Entry (context preserved) → Enter Values → Submit | 4 | 1 | Clean single workspace; minor clutter from custom analyte buttons | Result Entry (auto-loaded) → Enter Analytes & Upload → Submit for Verify | 3 (est.) | 1 (est.) | Numeric/qualitative validation, Catalogue ranges, draft persistence | **Medium** |
| **Lab** | `LAB-T09` | Handle Critical Result | Result Entry Submit → Messages & Alerts → Critical Results → Notify MD → Read-Back Ack | 5 | 3 | Escalation requires navigating away to Messages & Alerts unless using banner | Critical Detected → Immediate Inline Notify MD Prompt → Read-Back Ack | 3 (est.) | 2 (est.) | Immediate escalation on entry, mandatory verbatim read-back, no silent dismiss | **High** |
| **Lab** | `LAB-T10` | Pathologist Review | Dashboard / Testing & Results → Verification → Review → Return / Approve | 3 | 2 | Pre-checked attestation box; well-organized side-by-side pane | Pending Verification → Review Complete Report → Return or Sign | 2 (est.) | 1 (est.) | Pathologist-only (`canVerifyResults`), QC pass re-check, correction history | **Medium** |
| **Lab** | `LAB-T11` | Publish Final Report | Verification → Sign & Publish → Reports & Catalogue → Download PDF | 4 | 2 | Report download requires switching to Reports tab unless using modal | Verification → Sign & Publish (with Direct PDF Download CTA) | 2 (est.) | 1 (est.) | Digital signature hash, immutable historical range snapshot | **Medium** |
| **Lab** | `LAB-T12` | Compare Historical Results | Reports & Catalogue → Trend Report Sub-tab → Select Patient/Analyte → Export | 4 | 2 | Clean tabular trends; patient could link straight from Report Viewer | Report Viewer → "Compare Trends for Patient" (pre-filtered) → Export | 2 (est.) | 1 (est.) | Safe zero/qualitative/unit-mismatch delta math | **Low** |
| **Lab** | `LAB-T13` | Manage Appointments | Orders & Queue → Appointments Tab → Schedule / Reschedule / Cancel | 4 | 2 | Allows double-booking identical date/time slot (`P2`) | Appointments → Available Slot Picker (conflict check) → Confirm | 3 (est.) | 1 (est.) | Slot conflict detection, audit logging | **Medium** |
| **Lab** | `LAB-T14` | Review Patient Info & RPM | Patients & Care → Patient Info → Pick Patient → View / Request Consent | 4 | 2 | Sidebar entry forces picking patient manually even when inspecting an order | Order Drawer → "Patient Clinical Context" (auto-loaded) | 2 (est.) | 1 (est.) | Consent masking (`Diagnosis`, `Allergies`, `RPM`, `Contact`), read-only vitals | **Medium** |
| **Lab** | `LAB-T15` | Manage Test Catalogue | Reports & Catalogue → Test Catalogue → Search → Edit Modal | 4 | 2 | Long modal form with metadata + analytes together | Test Catalogue → Search → Tabbed Test Config (Basics / Analytes) → Save | 3 (est.) | 1 (est.) | Pathologist-only edit, historical snapshot preservation | **Low** |
| **Lab** | `LAB-T16` | Request Inventory | Inventory & Billing → Inventory → Choose Type Modal → Submit | 3 | 2 | Clean request-only workflow with 6 category buttons | Inventory → "+ New Request" (single unified category dropdown) → Submit | 2 (est.) | 1 (est.) | Positive quantity validation, facility scope, no stock adjustment | **Low** |
| **Lab** | `LAB-T17` | View Billing Status | Inventory & Billing → Billing Tab → Search Order → View Invoice | 3 | 2 | Also visible inside Order Drawer (good!), no issues | Order Details → Inline Billing Summary (or Billing Tab) | 2 (est.) | 1 (est.) | Strictly read-only (zero payment/refund/edit actions) | **Low** |
| **Lab** | `LAB-T18` | Manage Communications | Messages & Alerts → Doctor Chat / Patient Comms / Notifications | 3 | 2 | Smooth template replies and consent-safe patient comms | Notification / Alert → Related Order & Chat Thread → Reply | 2 (est.) | 1 (est.) | Consent-safe delivery channel (`Encrypted Portal` fallback) | **Low** |
| **Lab** | `LAB-T19` | Generate Operational Reports | Reports & Catalogue → Ops Reports → Select 1 of 9 Types → Filter → Export CSV | 4 | 1 | Clean tabular controls across all 9 report types | Ops Reports → Report Type + Period → Export CSV | 3 (est.) | 1 (est.) | Accurate totals matching DataStore, facility isolation | **Low** |
| **Lab** | `LAB-T20` | Personal Settings & Leave | Settings → 7 Sub-tabs (Profile, Leaves, Notifs, Lang, Printers, Password, Audit) → Logout | 3 | 2 | Leave & Holidays nested inside Settings; works cleanly | Profile / Settings → Task → Sign Out | 2 (est.) | 1 (est.) | Critical alerts locked ON, no self-approval on leave, audit read-only | **Low** |
| **HR** | `HR-T01` | Start Working Day | Login (+OTP) → HR Dashboard (12 KPIs + Attention Items) | 3 | 1 | 12 KPIs + missing Recruitment & Pending Docs in primary queue | Dashboard → Unified Action Queue (Leave, Licences, Docs, Exceptions, Candidates, Payroll) | 2 (est.) | 1 (est.) | Facility isolation, role auth + MFA | **Medium** |
| **HR** | `HR-T02` | Recruit Employee | Recruitment → Candidate Drawer → Advance Stages → Accepted → Manual Staff Entry | 6 | 3 | Accepted candidate does not hand off pre-filled data to Onboarding wizard | Candidate Accepted → 1-Click "Convert to Onboarding" (pre-filled) → Save | 3 (est.) | 2 (est.) | Duplicate MPI/email check, job approval gate | **High** |
| **HR** | `HR-T03` | Hire First-Time Professional | Staff → Add Staff → Step 1 New Prof ID → Step 2 Employment → Step 3 Docs | 6 | 3 | Good 3-step wizard, though Step 2 combines Employment + Comp + Bank in one long view | Add Staff → New Prof → Role-Specific Required Docs & Rates → Submit | 4 (est.) | 2 (est.) | Duplicate MPI check, unverified login status until verified | **Medium** |
| **HR** | `HR-T04` | Hire Existing Professional | Staff → Add Staff → Search MPI → Select → Employment & Docs | 5 | 2 | Works cleanly and reuses MPI without duplicating identity | Add Staff → Search MPI → Add Facility Contract & Comp → Save | 4 (est.) | 2 (est.) | Reuse existing MPI, separate facility employment record | **Medium** |
| **HR** | `HR-T05` | Collect Employee Documents | Staff Drawer OR Sidebar Documents → Select Employee → Upload / Verify / Replace | 5 | 3 | Duplicated between Staff Drawer and standalone Documents module | Unified Employee Profile → Documents Tab (Role Checklist + Versioning) | 3 (est.) | 1 (est.) | File type/size validation, actual content persistence, confidential gating | **High** |
| **HR** | `HR-T06` | Configure Compensation | Staff Drawer OR Sidebar Compensation → Select Employee → Edit Structure | 5 | 3 | Separated into standalone module; negative bonus unchecked in `computeCompensation` | Unified Employee Profile → Compensation Tab (hides irrelevant model fields) | 3 (est.) | 1 (est.) | Positive rate validation, effective dates, HR self-edit block | **High** |
| **HR** | `HR-T07` | Collect Bank Details | Staff Directory → Employee Drawer → Payment Details → Save / Verify | 5 | 2 | Buried inside Employee Drawer scroll; self-approval checks must remain strict | Employee Profile → Payment Tab (Masked + Proof Upload + Independent Review) | 3 (est.) | 1 (est.) | Account masking, independent finance verification, HR self-approval block | **Medium** |
| **HR** | `HR-T08` | Review Licences & CPD | Dashboard Alert / Licences → Filter Expiring → Open Employee → Remind / Sync | 4 | 2 | Cannot send bulk reminders or upload renewed licence directly from Dashboard alert row | Expiring Licence Alert → Inline "Remind / Review Renewal" → Verify | 2 (est.) | 1 (est.) | Council-confirmed vs self-reported CPD separation, regulatory deadline | **High** |
| **HR** | `HR-T09` | Manage Employment | Sidebar Employment → Search Employee → Update Contract / Dept | 5 | 2 | Separated from Staff Directory profile (5 fragmented employee sidebar modules) | Employee Profile → Employment & Contract History Tab | 3 (est.) | 1 (est.) | Effective date validation (`end >= start`), historical preservation | **High** |
| **HR** | `HR-T10..T13` | Rostering, 350 Nurses, Shortages & On-Call | Rostering → Dept Overview → Workspace → 6 Tabs (Timetable/Coverage/Conflicts/Gen/On-Call) → Publish | 7 | 3 | 6 tabs + top buttons in Workspace; good bulk/pattern/pagination (`Showing 1–25 of 351`) | Dept Workspace → Generate/Pattern → Fix Conflicts/Shortages Only → Publish | 4 (est.) | 2 (est.) | Mandatory Tier 1 licence/leave/rest checks before publish, shortage visibility | **Medium** |
| **HR** | `HR-T14` | Review Attendance | Sidebar Attendance → Exceptions Tab → Filter → Correct Modal → Save | 4 | 2 | Clean Exceptions tab, though attendance correction does not flag approved-payroll impact inline | Dashboard Attendance Exceptions → Inline Correct with Audit Reason | 2 (est.) | 1 (est.) | GPS+Biometric dedup, audit reason, HR self-correction block | **Medium** |
| **HR** | `HR-T15` | Approve Employee Leave | Sidebar Leave → Pending Requests → Drawer → Check Balance → Approve/Reject | 5 | 2 | Does not show published-shift conflict impact inside approval drawer; allows overlapping dates (`P1`) | Dashboard Pending Leave → Drawer (Balance + Roster Impact) → Approve/Reject | 3 (est.) | 1 (est.) | Overlap prevention (`P1`), balance validation, rejection reason | **High** |
| **HR** | `HR-T16` | Apply for HR Personal Leave | Sidebar Leave → My Leave Tab → Apply → Submit | 4 | 2 | Independent approver properly enforced; clean flow | Header / Dashboard "My Leave" → Apply → Submit | 3 (est.) | 1 (est.) | No self-approval anywhere, balance check, overlap block | **Medium** |
| **HR** | `HR-T17..T20` | Monthly Payroll, 1,000 Staff, Finalize & Payslips | Payroll → Open Run → Calculate All → Filter Exceptions → Save/Submit/Approve/Finalize → Payslips → PDF | 9 | 3 | 19 buttons visible together across stages; `finalizeRun()` handler skips `Approved` check (`P0`); no bulk ZIP payslip download | Payroll Run → Load & Calculate All → Fix Exceptions Only → Single Stage CTA → Bulk Payslips | 5 (est.) | 2 (est.) | Independent approval gate in `finalizeRun()`, unverified bank export exclusion, locked snapshot | **Critical** |
| **HR** | `HR-T21` | Employee Self-Service (ESS) | Sidebar ESS → Switch Tabs (Profile/Roster/Attendance/Leave/Docs/Payslips) | 3 | 2 | Admin sidebar exposes ESS directly inside HR Admin shell | Role-appropriate ESS Home -> Task -> Submit Request | 2 (est.) | 1 (est.) | Employee only accesses own payslips/docs, request verification | **Low** |
| **HR** | `HR-T22` | Resignation & Clearance | Sidebar Exit & Clearance → New/Open Exit → Manager/HR/Clearance → Complete | 5 | 2 | Good staged checklist; should auto-highlight upcoming assigned shifts inline | Exit Drawer (Shows Upcoming Shifts + Equipment + Final Pay) → Complete | 3 (est.) | 1 (est.) | Historical payroll/clinical attribution preserved, access deactivation | **Medium** |
| **HR** | `HR-T23` | Generate HR Reports | Sidebar Reports → Select 1 of 4 Reports → Export CSV / PDF | 3 | 1 | Reports cover original 4 cleanly; missing direct reports for Recruitment/Exit | Reports → Select Report + Filters → Preview / Export | 3 (est.) | 1 (est.) | Facility & department scoping, confidential masking | **Low** |
| **HR** | `HR-T24` | End HR Working Day | Dashboard → Profile Pill → Sign Out | 3 | 1 | Clean logout; could show quick unfinished approvals/payroll summary | Header Sign Out (with Unfinished Approvals Reminder) | 2 (est.) | 1 (est.) | Session clear, Back-button block | **Low** |
| **MDir** | `MD-T01` | Morning Governance Review | Login (+MFA) → Dashboard (4 KPIs + Safety Banner + Priority Queue) | 3 | 1 | `getDashboardCounts()` ignores active facility (`P1`) | Dashboard (Facility-Scoped Priority Queue) → Review Item | 2 (est.) | 1 (est.) | Mandatory MFA, facility filter, non-dismissible critical alerts | **High** |
| **MDir** | `MD-T02..T04` | Clinical Approvals (Care Plan/Med/Workflow) | Sidebar Approvals → Select Request → Review Details → Reason/Attest → Decide | 4 | 2 | Duplicate `Approve` allowed on already-Approved item (`P2`) | Dashboard Pending Approvals → Single-Decision Workspace | 3 (est.) | 1 (est.) | Reason >=8 chars for reject/revision, immutable snapshot, block dup approve | **Medium** |
| **MDir** | `MD-T05` | Approve & Publish Policy | Sidebar Policies → Select Policy → Review Versions → Approve → Publish | 5 | 2 | Clean workflow; version diff summary could be highlighted at top | Pending Policy → Version Comparison Banner → Approve & Publish | 3 (est.) | 1 (est.) | Block draft publish, preserve Superseded versions | **Low** |
| **MDir** | `MD-T06` | Review Clinical Audit | Sidebar Audits → Audit Drawer → Close → Switch to Follow-Up Tab → New Follow-Up | 5 | 2 | Follow-up creation requires switching tabs away from open Audit Drawer | Audit Drawer → Inline "+ Create Follow-Up for Finding" | 3 (est.) | 1 (est.) | Source audits strictly read-only, separate follow-ups | **Medium** |
| **MDir** | `MD-T07` | Review Exceptional Access | Sidebar Exceptional Access → Select Request → Reason >=8 chars → 1st Approve | 4 | 2 | Well-structured single workspace with strict dual approval & expiry | Dashboard Pending Access → Review Scope & Expiry → Decide | 3 (est.) | 1 (est.) | Dual independent approval, no self/duplicate approval, auto-expiry | **Low** |
| **MDir** | `MD-T08..T09` | Clinical Incident & CAPA | Sidebar Incidents → Select Incident → Review RCA → Decide CAPA → Closure Review | 5 | 2 | Clean unified workspace; adding "CAPA Overdue" filter aids scale | Dashboard Incident → Unified Workspace (RCA + CAPA + Closure) | 3 (est.) | 1 (est.) | Immutable original incident, CAPA != Closure, incomplete action blocks close | **Low** |
| **MDir** | `MD-T10..T13` | Depts, Quality, Reports & End of Day | Sidebar Depts / Quality / Reports / Settings → Inspect / Export PDF → Sign Out | 4 | 2 | Add "Needs Attention Only" toggle on 9 departments; otherwise very clean | Depts ("Attention Only") / Reports (Export PDF) → Sign Out | 2 (est.) | 1 (est.) | Zero-denom KPI `N/A`, approved-only reports, critical alerts locked ON | **Low** |

---

## 3. High-Volume UI/UX Usability Results (Section 20)

| Portal | Synthetic Dataset | DOM Rows Rendered | Pagination / Search / Bulk Controls | UI/UX Verdict & Scalable Recommendation |
|---|---|---:|---|---|
| **HR Staff Directory** | 1,007 staff (`VOL-1..1000` + 7 seed) | **8** (`Showing 1–8 of 1007`) | Paginated (8/page), search & dept filters active | **PASS** — Responsive and clean; add "Jump to Page" or 25/50 page-size selector for rapid triage. |
| **HR Department Rostering** | 351 Nursing staff (`VOL-1..350` + 1 seed) | **25** (`Showing 1–25 of 351`) | Paginated (25/page) + Bulk Select across pages | **PASS** — Practical for 350 nurses; surface an "Unassigned / Exceptions Only" quick toggle right next to Publish. |
| **Lab Orders Queue** | 108 orders (`ORD-VOL-1..100` + 8 seed) | **116** (all in DOM!) | **No pagination** (`hasPagination: false`); filters present | **PARTIAL (High)** — Rendering 100+ rows in a single table creates heavy scroll & slows scanning; add client-side pagination (20/page) and pin STAT/Recollect at top. |
| **Medical Director Approvals** | 54 approvals (50 synthetic + 4 seed) | Unpaginated list | **No pagination**; category tabs present | **PARTIAL (Medium)** — Add pagination or virtualized list + "Urgent / Overdue Only" filter when approvals exceed 20 items. |

---

## 4. Portal-Wise Simplification Plans & Ideal Daily User Journeys

### A. Nurse Portal — Simplification Plan & Ideal Daily Journey
- **A. Daily Work Starting Point:** Nursing Overview Dashboard showing a **Today's Priority Work Queue** (combining Shift Status, Pending/Overdue Tasks, **Medications Due**, **Vitals Pending**, and **Incoming Handover** banner) rather than 5 static KPIs that omit meds/vitals.
- **B. Most Frequent Tasks:** Recording vitals (`NUR-T05`), administering due medications (`NUR-T07`), completing routine shift tasks (`NUR-T06`), collecting IPD lab samples (`NUR-T09`), and shift handover (`NUR-T02/T16`).
- **C. Simplest Entry Points:** Clicking "Record Vitals" or "Give Med" directly from Today's Work / Patient row instead of navigating `Dashboard -> Patients -> Detail -> Back -> Clinical Care -> Select Patient Again`.
- **D. Unnecessary Navigation:** Assessment (`NUR-T04`) is detached from Patient Detail; eMAR (`NUR-T07`) is missing from primary navigation (`#medications` redirects to Tasks); Discharge (`NUR-T15`) is separated from Education (`NUR-T14`).
- **E. Repeated Data Entry:** Patient selection is repeated across Vitals, Assessment, Care Plans, and Education; Handover notes can default to structured live patient summaries with exception-only free text.
- **F. Complex Forms:** Vitals form displays 12–15 inputs flatly—group into **Core 6 Bedside Vitals** + collapsible **Anthropometric & Extended Observations** (`BMI`, `Cholesterol`, `Manual`).
- **G. Excessive Action Buttons:** Tasks table renders **47** visible buttons and Discharge renders **47** buttons—replace row-level multi-buttons with 1 primary stage button + `⋯` secondary menu.
- **H. Excessive Filters:** Keep `All`, `Urgent/Overdue`, `Vitals Due`, `Meds Due` visible; move secondary categories into an `Advanced Filters` toggle.
- **I. High-Volume Work:** Add a **Ward Medication Round** batch view (list all due doses for Ward 2, still requiring per-patient allergy/5-Rights confirmation before `Given`), and "Select All Assigned" in Shift Handover.
- **J. Missing Real-Life Functionality:** Real login/workstation lock (`NUR-T01`), unchecked allergy ack & duplicate `Given` prevention (`NUR-T07`), per-receiver split handover ack (`NUR-T16`), real date/physiologic vitals validation (`NUR-T05`), and global-search consent masking (`NUR-T13`).
- **K. Ideal Daily Journey:** `Sign In & Start Shift` → `Accept Incoming Handover` → `Today's Priority Work Queue (Meds Due + Vitals Due + Urgent Orders + Lab Draws)` → `Respond to Critical Alerts` → `Submit Outgoing Handover & Sign Out`.
- **Top 5 Highest-Impact Improvements:** (1) Expose Ward eMAR Round + fix P0 allergy/duplicate/discharged safety checks; (2) Add "Today's Work" action shortcuts (Direct Vitals / Assessment / Meds) preserving patient context; (3) Fix Vitals validation & live date + collapsible extra fields; (4) Fix Shift Handover per-nurse split ack & live post-submit alert refresh; (5) Mask restricted diagnoses in Dashboard table & Global Search (`Ctrl+K`) + add workstation Sign Out lock.

### B. Laboratory Portal — Simplification Plan & Ideal Daily Journey
- **A. Daily Work Starting Point:** Role-filtered **Today's Work Queue** (already sorted by Phlebotomy vs MLS vs Pathologist!) without duplicating tables across `ConnectedLabUI` and `OrdersSamplesModule`.
- **B. Most Frequent Tasks:** Accepting orders (`LAB-T02`), collecting & barcoding samples (`LAB-T04`), receiving/rejecting (`LAB-T05/06`), bench processing & QC (`LAB-T07`), entering results (`LAB-T08`), critical read-back (`LAB-T09`), and Pathologist verification (`LAB-T10/11`).
- **C. Simplest Entry Points:** Single unified Order Workspace (`Accept -> Charges/Print -> Collect -> Receive -> Process -> Enter -> Verify -> Publish`) so staff never hunt across tabs for the active order.
- **D. Unnecessary Navigation:** After Result Entry triggers a critical flag, staff must switch to `Messages & Alerts -> Critical Results` to log clinician notification/read-back; after Pathologist sign-off, downloading PDF requires switching to `Reports` (or opening report modal).
- **E. Repeated Data Entry:** `Patients & Care -> Patient Info` requires selecting a patient from scratch if opened via sidebar rather than linking from Order Drawer; Inventory has 6 separate request modals where 1 modal with a category selector suffices.
- **F. Complex Forms:** Sample Collection wizard shows 3 steps + 11 fields when entered via sidebar; keep the existing Order-preselected bypass and collapse optional home-courier notes.
- **G. Excessive Action Buttons:** `Orders & Queue` renders **54** buttons (including duplicate Connected Lab UI actions); `Dashboard` renders **30** buttons. Show 1 primary stage button per row (`Accept` → `Collect` → `Receive` → `Start Test` → `Enter Results` → `Verify & Sign` → `Download PDF`) + `⋯` menu.
- **H. Excessive Filters:** Keep `All`, `Urgent/STAT`, `Recollect`, `Awaiting Verify` pills prominent; move doctor/date/source dropdowns into collapsible `More Filters`.
- **I. High-Volume Work:** Add **pagination (20/page)** to `Lab Orders` (currently renders all 116+ DOM rows without pagination) and batch barcode label printing.
- **J. Missing Real-Life Functionality:** Fix P0 MFA bypass (`auth.js:280`), fix P0 `moveSampleToTesting` reactivating `Rejected` specimens (`orders-samples.js:2650`), block duplicate sample receipt, and add appointment slot-conflict detection.
- **K. Ideal Daily Journey:** `Sign In (+Strict MFA)` → `Role-Sorted Work Queue` → `Accept Order & Check Charges` → `Collect & Barcode` → `Receive & Process (QC Gated)` → `Enter Results (+Inline Critical Notify)` → `Pathologist Verify & Publish PDF` → `Sign Out`.
- **Top 5 Highest-Impact Improvements:** (1) Fix P0 `auth.js:280` MFA `&&` -> `||`; (2) Fix P0 `moveSampleToTesting` `Rejected` guard & duplicate receipt block; (3) Merge/deduplicate `ConnectedLabUI` and `Lab Orders` tables + add pagination for 100+ orders; (4) Add inline Critical Notify / Read-Back prompt upon Result Entry submission; (5) Add "Download Signed PDF" CTA directly on Pathologist sign-off confirmation toast/modal.

### C. HR & Payroll Portal — Simplification Plan & Ideal Daily Journey
- **A. Daily Work Starting Point:** **HR Action Queue** on Dashboard surfacing pending Leave (with shift-conflict preview), Expiring Licences, Pending Employee Docs, Attendance Exceptions, Accepted Candidates awaiting onboarding, and Active Payroll status.
- **B. Most Frequent Tasks:** Leave approvals (`HR-T15`), attendance exception fixes (`HR-T14`), licence renewal tracking (`HR-T08`), department rostering (`HR-T10/11`), and monthly payroll run (`HR-T17..T20`).
- **C. Simplest Entry Points:** Clicking an employee anywhere (Dashboard, Leave, Licences, Attendance, Recruitment) opens one **Unified Employee Profile** with preserved employee context.
- **D. Unnecessary Navigation:** Employee data is fragmented across **5 separate sidebar modules** (`Staff Directory`, `Employment Management`, `Compensation & Salary`, `Licence & CPD`, `Document Management`), forcing HR to search the same employee repeatedly; Accepted Recruitment candidates do not auto-launch Onboarding.
- **E. Repeated Data Entry:** Candidate-to-Onboarding handoff should pre-fill name, email, department, and role; Licence/Doc uploads should auto-link to the unified Document store.
- **F. Complex Forms:** Onboarding Step 2 combines Employment + Compensation + Bank Details; hide irrelevant compensation fields based on selected model (e.g., hide `Per-Consultation Rate` when `Monthly Salary + Bonus` is selected).
- **G. Excessive Action Buttons:** Payroll Workspace shows **19** buttons together across Draft/Submit/Approve/Finalize/Export—display only the active stage's primary CTA (`Calculate All` → `Submit for Approval` → `Approve` → `Finalize & Lock` → `Export & Payslips`).
- **H. Excessive Filters:** Keep `Status (All / Ready / Needs Review / Blocked)` and `Department` filters visible; tuck secondary search/sort controls neatly.
- **I. High-Volume Work:** Existing pagination (`8/page` Directory, `25/page` Roster, `Calculate All` across 1,000 employees in `60 ms`) is strong; add **1-click "Exceptions Only"** filter in both Roster (350 nurses) and Payroll (1,000 employees), plus bulk combined Payslip PDF export.
- **J. Missing Real-Life Functionality:** Enforce `run.status === "Approved"` inside `PayrollModule.finalizeRun()` (`P0`), prevent overlapping leave requests (`P1`), clamp negative compensation inputs (`P1`), and obtain product-owner rules for mid-month proration & post-finalization adjustments.
- **K. Ideal Daily Journey:** `Sign In (+MFA)` → `Dashboard Priority Action Queue` → `Convert Accepted Candidates / Clear Docs & Licences` → `Resolve Attendance Exceptions & Leave (with Roster Impact)` → `Generate & Publish Dept Rosters` → `Run & Finalize Exception-Filtered Payroll` → `Sign Out`.
- **Top 5 Highest-Impact Improvements:** (1) Fix P0 `finalizeRun()` approval guard, P1 leave overlap check, & P1 negative compensation clamping; (2) Stage-gate Payroll Workspace buttons (`1 Stage, 1 Primary Action`); (3) Connect `Recruitment Accepted` → `1-Click Onboarding` with pre-filled details; (4) Add inline shift-conflict preview inside Leave Approval drawer; (5) Unify Employee Profile tabs so HR doesn't re-search across 5 modules.

### D. Medical Director Portal — Simplification Plan & Ideal Daily Journey
- **A. Daily Work Starting Point:** Executive Governance Dashboard scoped to the **selected active facility**, showing the **Priority Governance Queue** (Critical Safety Alerts, Pending Approvals, Open Serious Incidents, Dual-Approval Access Requests).
- **B. Most Frequent Tasks:** Reviewing Clinical Approvals (`MD-T02..04`), Exceptional Access 1st/2nd approvals (`MD-T07`), Incident & CAPA reviews (`MD-T08/09`), Policy approvals (`MD-T05`), and Regulatory PDFs (`MD-T12`).
- **C. Simplest Entry Points:** Priority Queue rows on Dashboard already jump directly to the exact item—keep that pattern and ensure Facility Switcher updates every KPI and list.
- **D. Unnecessary Navigation:** Creating an Audit Follow-Up requires closing the Audit Drawer and switching to the `Follow-Up Actions` tab (`MD-T06`).
- **E. Repeated Data Entry:** Auto-link audit ID, finding ID, and responsible department when creating a follow-up from an open Audit Finding.
- **F. Complex Forms:** Already concise and well-scoped; keep >=8-character governance reason fields.
- **G. Excessive Action Buttons:** Very clean across all 11 modules (`4–9` buttons per workspace; Dashboard has `27` including queue row buttons). Disable/hide `Approve` once a Clinical Approval is already `Approved` (`P2`).
- **H. Excessive Filters:** Add `"CAPA Overdue"` filter in Incidents and `"Needs Attention Only"` toggle in Department Oversight (`9` depts).
- **I. High-Volume Work:** Add pagination (15–20/page) to Clinical Approvals & Incidents queues for hospitals with 50+ concurrent requests.
- **J. Missing Real-Life Functionality:** Fix `P1` `DataStore.getDashboardCounts()` missing active-facility filtering, and block duplicate approval overwrite on already-`Approved` requests (`P2`).
- **K. Ideal Daily Journey:** `Sign In (+Mandatory MFA)` → `Facility-Scoped Governance Dashboard` → `Decide Priority Clinical Approvals & Exceptional Access` → `Review Serious Incidents & CAPA` → `Publish Approved Policies & Export Regulatory PDFs` → `Sign Out`.
- **Top 5 Highest-Impact Improvements:** (1) Scope `getDashboardCounts()` and lists by active facility (`P1`); (2) Block duplicate `Approve` on already-Approved requests (`P2`); (3) Add inline `+ Create Follow-Up` inside Audit Finding Drawer (`MD-T06`); (4) Add `"Needs Attention Only"` filter on 9-Department Oversight; (5) Add pagination + `"Overdue / Urgent"` filter to Approvals & Incidents queues for 50+ item volumes.

---

## 5. Final Recommendations Across All Portals (Direct Answers to Section 32)

1. **Which tasks need fewer clicks immediately?** Nurse Vitals (`5→3`), Nurse Initial Assessment (`7→3`), Nurse Ward eMAR (`6/patient → 3 batch`), HR Employee Profile edits across 5 modules (`8→3`), HR Candidate-to-Onboarding (`6→3`), Lab Sample Collection/Receive (`7→4`), and MDir Audit Follow-Up (`5→3`).
2. **Which tasks need direct Dashboard actions?** Nurse `Medications Due`, `Vitals Pending`, and `Incoming Handover`; Lab `New Orders -> Accept` (already good, auto-open details); HR `Expiring Licences -> Remind` and `Pending Leave -> Inline Review`; Medical Director facility-scoped `Priority Queue`.
3. **Which related actions should be combined?** Nurse `Collect Lab Sample` + `Send to Lab`; Nurse `Care Plans` + `Patient Education` + `Discharge Readiness`; Lab `Accept` → `Order Details & Charges`; HR `Recruitment Accepted` → `Onboarding`; MDir `Audit Drawer` + `Create Follow-Up`.
4. **Which data should auto-populate (never pre-approving safety checks)?** Patient context across Vitals/Assessment/Education; Ordering Doctor & Test Prices on Lab Orders; Candidate Name/Email/Dept/Role into HR Onboarding; Employee Balance & Shift Impact in HR Leave Approval; Audit/Finding IDs in MDir Follow-Up.
5. **Which technical terms should be replaced?** Replace `"Tier 1 constraint violation"` with `"Professional licence expired — View Licence"`; `"Consent Category Violation"` with `"Patient restricted diagnosis — Request Access"`; `"Invalid input"` with `"SpO2 must be 0–100% — Check reading"`; `"Payroll status blocked"` with `"3 employees missing bank verification or rate — Review"`.
6. **Which safety controls MUST remain completely unchanged (or strengthened)?** Lab 2-Identifier check, QC gates (`Not Started`/`Pending`/`Failed`), Pathologist-only verification, Critical read-back acknowledgement; Nurse allergy warning (un-prechecked!), 5-Rights, Break-Glass justification & audit; HR independent payroll approval (`finalizeRun` fixed!), HR self-leave/self-bank block, unverified bank payment exclusion; Medical Director mandatory MFA, dual independent exceptional-access approval + expiry, read-only source audits/incidents, CAPA != Closure, and non-dismissible critical safety alerts.


---

## PART III — FRONTEND WORKFLOW SIMPLIFICATION & REAL-LIFE REGRESSION RESULTS (PHASES 1–6)

All code improvements were implemented strictly within the existing client-side HTML5 / CSS3 / Vanilla JS / `localStorage` / `sessionStorage` prototype architecture. Existing sidebars, menu names/orders, headers, user profile UI, branding, and clinical/governance safety gates remain intact or strengthened.

### 1. Modified Files Across All 4 Portals

- **Nurse Portal (`s:\medora\nurse-portal\js\`, mirrored identically via SHA-256 hash verification to `s:\medora\js\` and `s:\medora\nurse-portal-live\js\`):**
  - `app.js` — Masked `primaryDiagnosis` on `consentRestricted` patients inside Global Search unless break-glass authorization (`localStorage` or `sessionStorage`) is active.
  - `dashboard.js` — Redesigned task-oriented Nursing Overview keeping sidebar & header unchanged: max 4 primary KPI cards (`Assigned Patients`, `New Patients`, `Pending Tasks`, `Overdue Tasks`), active Shift & Assigned Ward header bar (`Ward Med Round` + `Shift Handover` shortcuts), separate Incoming Handover alert strip, prominent Newly Assigned Patients cards (`Patient Summary` → `Start Assessment`), **Today's Priority Work Queue** unifying vitals, meds, tasks, lab collections, doctor orders, assessments, and education with `All / Urgent-Overdue / Medications Due / Vitals Due / More Filters`, and confirmation-note modal routing on critical alert acknowledgment.
  - `clinical.js` — Added **Ward Med Round** tab inside `Clinical Care`, masked restricted diagnosis in Vitals patient list & context strip, grouped Vitals form into Core 6 Bedside Vitals + collapsible `<details>` for optional/extended parameters, added physiologic plausibility validation (`NaN`, negative, `diastolic >= systolic`, impossible bounds) while preserving abnormal clinical alerts, replaced hardcoded `'2026-11-20'` with live ISO date, moved drafts to `localStorage`, added return-to-dashboard support when launched from Today's Work, and hardened eMAR (`#medAllergyAckCheck` & all 5-Rights checkboxes unchecked & interactive/required, added `Held` outcome, blocked duplicate `Given` and `Discharged`-patient MAR).
  - `tasks.js` — Simplified row actions to 1 stage primary action + `<details>` **More Actions** menu with clinical exception options (`Patient Refused`, `Equipment Unavailable`, `Requires Assistance`, `Handed Over` — never marked `Completed`), plus `Group By` (`Priority`, `Patient`, `Scheduled Time`).
  - `patients.js` — Enforced active hospital workspace isolation on `#patient-detail?id=...`, added `Start Assessment` & `Medications` quick buttons, added `assessment`/`orders`/`careplan` tab normalization, checked both `localStorage` and `sessionStorage` for break-glass access, and added a **Discharge Readiness Summary Strip** above discharge authorization.
  - `shift-handover.js` — Enforced per-nurse split handover tracking (`h.nurseAcknowledgements`), blocked duplicate acceptances, merged live post-submit critical alerts & pending medications into snapshot review, and revalidated admission status in `_finalizeCompletion` (skipping discharged patients).
- **Laboratory Portal (`s:\medora\laboratory-portal\js\`):**
  - `auth.js` — Fixed MFA verification (`!entered || entered !== user.mfaDemoCode`), blocking arbitrary 6-digit OTPs (`000000`).
  - `orders-samples.js` — Added `All Orders / Urgent-STAT / Recollection Required / Awaiting Verification / More Filters` pills and 25-row client-side pagination to Lab Orders (`120+` row stress tested), collapsed optional collection metadata into `<details>`, prevented double-booked appointment slots in `submitScheduleAppt`, and blocked `Rejected` / duplicate receipt transitions in `markSampleReceived` & `moveSampleToTesting`.
  - `testing-results.js` — Added immediate **Critical Value Detected — Notify Ordering Doctor** prompt right after submitting critical results, and direct **View / Print / Download Signed PDF** modal immediately after Pathologist digital sign-off.
  - `ops-admin.js` — Consolidated 6 inventory request buttons into 1 primary `+ New Request` action (with category dropdown inside modal) + `Report Equipment Issue`.
- **HR & Payroll Portal (`s:\medora\hr-payroll-portal\js\`):**
  - `data.js` — Clamped negative compensation & deduction inputs cleanly to `>= 0` in `computeCompensation`.
  - `dashboard.js` — Consolidated 12 KPI tiles into **4 primary actionable KPI cards** while preserving department/type filters and actionable task rows.
  - `payroll.js` — Enforced `if (run.status !== "Approved") return false;` inside `finalizeRun`, and added prominent `Exceptions Only` filter toggle beside validation status filters.
  - `rostering-attendance-leave.js` — Changed default Attendance view to `Exceptions` (`attendanceState.tab = "exceptions"`), blocked overlapping leave dates per staff member in `submitLeaveRequest`, and surfaced department peer leave overlaps alongside available balance & roster shift impact in Leave Request Review.
  - `staff-licences.js` — Expanded `openEmployeeDrawer` to **8 unified inline tabs** (`Overview & Employment`, `Contract`, `Licence & CPD`, `Compensation`, `Payment Details`, `Documents`, `Attendance & Leave`, `Duty Roster`).
  - `comp-ess-docs.js` — Added dynamic Base Amount vs Unit Rate field visibility toggling per selected compensation model and clamped negative amounts.
  - `recruitment-exit.js` — Added direct 1-click `Start Onboarding` CTA on accepted/verified/hired candidate rows.
- **Medical Director Portal (`s:\medora\medical-director-portal\js\`):**
  - `data.js` — Scoped `getDashboardCounts()` strictly to `getActiveFacility()`, and blocked duplicate `Approve` overwrites on already-`Approved` clinical approval versions in `decideClinicalApproval`.
  - `approvals-policies-audits.js` — Added `All / Pending Review / Urgent-Critical / Overdue` quick buttons + 25-row pagination (`55+` row stress tested) in Clinical Approvals, and inline `+ Create Follow-Up` button on individual findings inside Audit Evidence Drawer pre-populating Audit ID & Finding ID.
  - `departments-quality.js` — Added `Needs Attention Only` toggle filter on Department Oversight.
  - `access-incidents.js` — Surfaced `CAPA Overdue` indicators directly in the Incident register.

### 2. Original vs Updated Daily Workflows & Observed Browser Verification (`2026-12-04`)

| Portal & Workflow | Original Path / Clicks | Updated Path / Clicks | Observed Regression Verification |
|---|---|---|---|
| **Nurse: Dashboard → Record Vitals** | Sidebar `Clinical Care` → Search/Select patient → Expand 12-field form (`~5 clicks`, 2 screens, manual context hunt) | Dashboard `Today's Priority Work Queue` → `Record Vitals` (`1 click` directly opens patient Core 6 Bedside Vitals → Submit auto-returns to Dashboard) | `PASS` (`phase1_nurse_test.js` — `NUR_QUEUE_TO_VITALS_CTX`, `NUR_VITALS_PROGRESSIVE_DISCLOSURE`, `NUR_VITALS_RETURN_DASHBOARD`, `NUR_VITALS_LIVE_DATE`) |
| **Nurse: New Patient → Assessment** | `Patients` → Select row → Tab switch → `Open Assessment` (`5–7 clicks`, 3 screens) | Dashboard `Newly Assigned Patients` → `Start Assessment` (`1 click` directly into preselected patient assessment) | `PASS` (verified via Dashboard contextual route to `patient-detail?subTab=assessment`) |
| **Nurse: Medication Pass (Ward eMAR)** | Open each patient chart → `Medications` tab → Open modal with prechecked allergy/disabled 5-rights (`~6 clicks/patient`) | Dashboard `Ward Med Round` → Filter `Due Now` → `Administer` with unchecked allergy & interactive 5-Rights (`2 clicks` to form + safety checks) | `PASS` (`NUR_WARD_MED_ROUND`, `NUR_EMAR_5RIGHTS_INTERACTIVE`, `NUR_EMAR_ALLERGY_UNCHECKED`, `NUR_EMAR_DISCHARGED_BLOCK`) |
| **Nurse: Task Exceptions** | 3–4 cramped action buttons per row; exceptions often mis-logged or buried | 1 stage Primary Action + `More Actions ▾` structured exceptions (`Patient Refused`, `Equipment Unavailable`, `Requires Assistance`, `Hand Over`) | `PASS` (`NUR_TASK_EXCEPTION_STATUS` — confirmed NOT marked `Completed`) |
| **Lab: High-Volume Orders & Signed PDF** | Unpaginated 116-row table; MFA bypass bug; post-signoff navigate to Reports for PDF (`~5 clicks`) | `All / Urgent-STAT / Recollect / Awaiting Verify` pills + 25/page pagination; strict OTP verify; immediate post-signoff `View / Print / Download Signed PDF` modal (`1 click` after sign-off) | `PASS` (`phase2_lab_test.js` — `9/9` checks passed incl. `120+` row pagination, MFA fix, Rejected sample guard, double-book block) |
| **HR: Employee Record & Payroll Exceptions** | Edit employee across 5 separate modules (`8+ clicks`), flat 12-KPI dashboard, Attendance defaulted to full table, `finalizeRun` lacked `Approved` gate | Unified 8-tab Employee Workspace drawer (`1 click` + tab), 4-KPI dashboard, Attendance opens on `Exceptions`, `Exceptions Only` payroll filter & `Approved` gate on `finalizeRun` | `PASS` (`phase3_hr_test.js` — `10/10` checks passed incl. `1,000+` payroll evaluation `<1.5s`, leave overlap block) |
| **MDir: Audit Follow-Up & Approvals** | Close Audit Drawer → switch tab → manually pick Audit ID (`~5 clicks`); unpaginated approvals; `getDashboardCounts` unscoped | Inline `+ Create Follow-Up` inside Audit Finding (`2 clicks`, pre-populated); 25/page paginated approvals; facility-scoped dashboard counts & duplicate-approve block | `PASS` (`phase4_mdir_test.js` — `8/8` checks passed incl. `55+` row approvals pagination, facility scoping) |

### 3. Consolidated End-to-End Regression Run Summary

Executed sequentially via headless Chromium (`node run_all_suites.js`, Exit Code `0`, zero uncaught `pageerror` exceptions):
- **`phase1_nurse_test.js` (Nurse Portal):** `22 / 22` PASS (`NUR-T01..T18` targeted fixes & safety checks)
- **`phase2_lab_test.js` (Laboratory Portal):** `9 / 9` PASS (`LAB-T01..T20` targeted fixes & P0/P1 guards)
- **`phase3_hr_test.js` (HR & Payroll Portal):** `10 / 10` PASS (`HR-T01..T24` targeted fixes & 1,000-row payroll scale check)
- **`phase4_mdir_test.js` (Medical Director Portal):** `8 / 8` PASS (`MD-T01..T13` targeted fixes & 55-row pagination check)
- **Grand Total:** **49 / 49 Automated Real-Browser Regression Assertions PASSED (`0 Failed`, `0 pageerror`)**.

### 4. Remaining Prototype Scope Notes & Owner Decisions
1. **Cross-Portal Shared Persistence Boundary (As Designed):** Separate `localStorage`/`sessionStorage` namespaces per portal remain in place during this frontend UI/UX prototype stage (`nurse-portal`, `laboratory-portal`, `hr-payroll-portal`, `medical-director-portal` except the pre-existing `medora_shared_lab_orders_v1` bridge). Backend API consolidation remains a future post-prototype architecture decision.
2. **Prototype Authentication Boundaries:** Prototype demo quick-fill roles remain active for local UI evaluation; Nurse Portal login remains frictionless single-profile entry by design until multi-nurse auth / backend session management is commissioned.


---

## PART IV — EXACT REQUIREMENT & WORKFLOW MATCHING AUDIT (SECTIONS 1–9)

> **Comparison Mode & Strict Evidence Disclosure:** Strictly frontend UI/UX audit with **zero source code modifications** performed during this phase. Workspace specification documents reviewed on disk: `README.md`, `CHANGELOG_AND_FEATURE_GUIDE.md`, `hr-payroll-portal/REQUIREMENT_TRACEABILITY_MATRIX.md`, `medical-director-portal/REQUIREMENT_TRACEABILITY_MATRIX.md`, and `laboratory-portal/docs/*`. External reference images (Medical Director mockups) and standalone unattached Word/PDF flowchart files referenced in Section 1–7 prompts are not stored inside `s:\medora`; therefore, visual layout comparison against unattached images is classified `NOT VERIFIED`, while every functional workflow, role rule, safety gate, and multi-step journey enumerated in Sections 1–7 was directly inspected in source code and executed in headless Chromium (`audit_7_areas.js` + `run_all_suites.js`).

---

### 1. Nurse Shift Handover (`s:\medora\nurse-portal\js\shift-handover.js`)

| Requirement / Step | Required Workflow | Current Actual Workflow | Classification | Missing Steps | Incorrect Steps | Unnecessary Steps | Observed Clicks | Recommended Simplified Workflow | Est. Clicks | Required Checks That Must Remain | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **1.1 Ward & Department Selection** | Select outgoing ward/department dynamically | `Outgoing Handover` selector updates ward/dept & patient filter | `MATCHED` | None | None | Extra session switcher bar sits above card | 1 | Keep ward dropdown pre-defaulted to assigned ward (`NUR-1024`) | 1 | Ward mismatch filtering | P2 |
| **1.2 Current Shift Selection** | Select current outgoing shift & compute next shift | `SHIFTS` selector auto-computes `toShift` (`Day -> Evening -> Night`) | `MATCHED` | None | None | None | 1 | Keep auto-computed `toShift` | 1 | Valid shift transition sequence | P2 |
| **1.3 Roster Availability & Assigned Incoming Nurse** | Check HR duty roster for incoming nurse | `checkIncomingAvailability` checks `PROTOTYPE_ROSTER_SLOTS` & populates eligible receivers | `SIMULATED` | None (simulated HR roster slots) | None | None | 1 | Auto-select primary incoming nurse when 1 eligible | 0–1 | Cross-ward eligibility & exclusion of outgoing nurse | P1 |
| **1.4 Unavailable Nurse → Charge Nurse Escalation & Assignment** | When no incoming nurse on roster, escalate to Charge Nurse to assign receiver | Tested on `ICU` Evening shift (`hasIncomingAssigned: false`): blocks submission, prompts `Escalate to Charge Nurse`, Charge Nurse assigns from eligible pool (`chargeAssignIncomingNurse`) | `MATCHED` | None | None | Requires switching demo Session selector role instead of simulated Charge Nurse modal | 4 | Keep escalation gate + allow simulated Charge Nurse assign prompt cleanly | 3 | Outgoing nurse cannot bypass unavailable incoming nurse | P0 |
| **1.5 Patient Selection & Patient-Wise Prep (Alerts, Vitals, Meds, Tasks)** | Select patients, auto-load vitals, critical alerts, pending meds, pending tasks, patient-specific notes | Auto-retrieves assigned patients, builds live snapshot (`buildPatientHandoverSnapshot`) with vitals, alerts, meds, labs, tasks, masked restricted diagnoses & per-patient note input | `MATCHED` | None | None | Selecting multiple patients across 2 tables/accordions | 2–3 | Add `Select All Assigned` / 1-line patient accordion summary | 1 | Consent restriction masking (`primaryDiagnosis` masked) & non-dismissal of alerts | P1 |
| **1.6 Outgoing Submission & Clarification Loop** | Submit immutable snapshot → Incoming may review or request clarification → Outgoing answers | `submitHandover` captures immutable `h.snapshot`; Incoming `requestClarification` sets `Clarification Required`; Outgoing `outgoingRespondClarification` logs thread & resubmits | `MATCHED` | None | None | Separate cards between Draft & Clarification tabs | 2–3 | Highlight active clarification banner directly at top of workspace | 2 | Immutable snapshot + full `discussion` audit log | P1 |
| **1.7 Incoming Acknowledgement & Charge Nurse Review** | Require explicit review & 3 acknowledgements; Charge Nurse final approval when required | Backend tracks per-nurse `nurseAcknowledgements` (`phase1_nurse_test.js` verified); Charge Nurse decision (`Approve`/`Return`) works | `PARTIALLY MATCHED` | UI does not scope/isolate patient list per split nurse | **`#ackCheckPatients`, `#ackCheckCritical`, `#ackCheckTasks` in `shift-handover.js:1474-1476` are PRE-CHECKED** by default | Nurse sees all patients even when assigned subset | 2 | Uncheck all 3 ack checkboxes; render "Your Assigned Patients" first and lock other nurses' patients | 4 | Non-prechecked 3 explicit acknowledgements + Charge Nurse gate | **P0** |
| **1.8 Split Receivers Isolation, Duplicate Ack & Patient Transfer Before Completion** | Prevent Nurse A accepting Nurse B's patients; handle post-submit critical alerts, duplicate ack, and discharged patients | Logic blocks duplicate ack, waits for all `patientReceivers`, merges live post-submit alerts in review text (`shift-handover.js:1430`), skips `Discharged` patients in `_finalizeCompletion` | `PARTIALLY MATCHED` | UI-level per-patient checkbox / isolation for Nurse A vs Nurse B in `_renderIncomingTab`; UI confirmation diff badge when post-submit critical alert appears | Whole-handover "Accept Handover" UI triggers ack without visually isolating split patient subset | Switching session dropdown manually for each nurse | 3 per nurse | Display nurse-scoped "My Assigned Patients to Accept" checklist + red badge for post-submit live alerts | 2 per nurse | Split completion wait, duplicate block, live discharge recheck, intact active alerts/meds | **P1** |
| **1.9 Handover Completion, Assignment Update & Audit History** | Transfer patient & pending task ownership (`assignedNurseId`), log full audit | `_finalizeCompletion` updates `patient.assignedNurseId` & pending tasks, preserves medication & unresolved alert states, writes `auditLog` + portal activity | `MATCHED` | None | None | None | 1 (Charge/Incoming click) | Keep automatic ownership transfer on completion | 1 | Never auto-complete meds/tasks or clear critical alerts on handover | P0 |

---

### 2. Nurse Laboratory Order Authorization (`s:\medora\nurse-portal\js\nurse-lab-flow.js` & `shared-lab-flow.js`)

| Path / Step | Required Workflow | Current Actual Workflow | Classification | Missing Steps | Incorrect Steps | Unnecessary Steps | Observed Clicks | Recommended Simplified Workflow | Est. Clicks | Required Checks That Must Remain | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **2.1 Path A: Existing Doctor Order** | Existing Doctor Order → View Order → Collect Specimen | `NurseLabFlow` renders `ORD-SH-*` doctor orders, `openTestDetailsModal` shows full details, primary `Collect Specimen` opens collection modal | `PARTIALLY MATCHED` | None | **`#nurseIdCheckName`, `#nurseIdCheckDob`, `#nurseFastingCheck` in `nurse-lab-flow.js:604-617` are PRE-CHECKED (`checked`)** | Requires closing Test Details modal before Collect unless clicking direct CTA | 2–3 | Uncheck all 2-ID & fasting checkboxes by default; keep direct `Collect Specimen` CTA on row | 3 | Mandatory unchecked 2-Identifier & fasting check | **P0** |
| **2.2 Path B: Authorized Standing Protocol** | Standing Protocol → Initiate Protocol-Based Order → Collect Specimen | Tested in `audit_7_areas.js` (`pathBOk: true`): `Standing Protocol Order` modal (`PROTO-SEPSIS`, Post-Op, Chest Pain, INR, DKA) creates authorized `Pending Collection` order ready for Collect | `SIMULATED` | None (institutional protocols seeded as simulated list) | Same prechecked `#nurseIdCheck*` in subsequent Collect modal | Choosing patient + protocol separately when already in Patient Summary | 4 | Preselect active patient when opened from Patient Detail | 3 | Protocol attribution logged (`Standing Protocol`) | P1 |
| **2.3 Path C: No Authorization → Request Doctor Order** | No Authorization → Request Doctor Order → Wait for Simulated Doctor Approval → Collect Specimen | Verified (`pathCBlockedUnauth: true`, `pathCApprovedAndCollected: true`): `requestDoctorOrder` creates `Awaiting Doctor Approval` status (`nurseVerifyAndCollect` blocks early collection!); simulated `Doctor Approve Order` unlocks `Collect Specimen` | `SIMULATED` | None (simulated doctor decision button properly substitutes missing Doctor Portal) | Prechecked `#nurseIdCheck*` on subsequent Collect modal | Extra click toggling between patient view and Lab queue | 5 | Show `Request Doctor Order` inline in Patient Labs tab with clear status pill | 4 | Hard block on unauthorized specimen collection (`authorizationStatus === "Awaiting Doctor Approval"`) | P0 |
| **2.4 Post-Auth Chain (`Collect → Label/Send → Track → Review Result → Notify MD`)** | Complete specimen draw, label/dispatch, track status, review published report, notify doctor | `confirmCollect` → `openBarcodeModal` → `openHandoverModal` → `Track Lab Status` pipeline → `openDoctorReportModal` + `openNotifyDoctorModal` all verified in `SharedLabFlow` | `MATCHED` | None | None (barcode generation + print + handover chain works) | Separate `Barcode` modal followed by separate `Handover` modal when nurse already stands at workstation | 5 | Combine `Label & Send` option right inside `Collect Sample` or Barcode modal footer (`Send Sample to Laboratory ->`, already partially linked!) | 3–4 | Unchecked 2-ID verification, barcode traceability, MD notification audit | P1 |

---

### 3. IPD Sample Collection (`nurse-lab-flow.js` & `connected-lab-ui.js`)

| Stage | Required Exact IPD Chain | Current Actual Implementation | Classification | Missing Steps | Incorrect Steps | Unnecessary Steps | Observed Clicks | Recommended Simplified Workflow | Est. Clicks | Required Checks That Must Remain | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **3.1 Nurse IPD Chain (`Simulated Doctor Order → Nurse Task → 2-ID Verify → Review Test/Sample → Collect → Barcode → Mark Collected → Send to Lab`)** | Same order ID (`ORD-SH-*`) visible across Nurse & Lab receiving queue | `SharedLabFlow` preserves exact `id` (`ORD-SH-1001`) from Doctor Order creation → Nurse Collection → `BC-1001-IPD` barcode → `In Transit` → Lab `Sample Receiving Queue` | `PARTIALLY MATCHED` | Unchecked interactive 2-ID enforcement in Nurse Collect modal | `#nurseIdCheckName`, `#nurseIdCheckDob` pre-checked (`idPrechecked: true` in `audit_7_areas.js`) | Extra navigation between `Pending Collection` and `Sample Handover` tabs | 5 | Combine Collect + Generate Barcode + Dispatch Handover cleanly with unchecked 2-ID | 3 | 2-ID check, fasting check, barcode generation, QNS/Rejection loop back to Nurse | **P0** |
| **3.2 Lab Receiving → Publication (`Lab Receiving → Sample Verification → Processing → QC → Result Entry → Authorized Verification → Publish → Doctor Availability`)** | Complete Lab intake, verification, processing, QC, entry, pathologist sign-off & simulated MD report visibility on same order reference | Handled inside `ConnectedLabUI` (`ORD-SH-*` exact same ID end-to-end) OR `OrdersSamplesModule` (`ORD-2026-*` separate dataset) | `PARTIALLY MATCHED` | **QC Gate UI** & **Pathologist-only gate (`user.canVerifyResults`)** are missing from `ConnectedLabUI`! | **`audit_7_areas.js` proved `connVerifyBlockedForPhleb: false`**: a `Phlebotomy Tech` can run `verify_publish` on `ORD-SH-1008` in `ConnectedLabUI`; `ConnectedLabUI.openResultEntryModal` skips QC execution check | Two parallel Lab data stores (`labOrders` vs `SharedLabFlow`) render separate panels | 6 (Lab side) | Unify `SharedLabFlow` IPD/OPD orders into `OrdersSamplesModule`/`TestingResultsModule` pipeline so QC & Pathologist-only sign-off govern BOTH IPD and OPD orders | 5 | Lab Sample Verification + Reject→Recollect + QC Pass gate + Pathologist-only digital sign-off | **P0** |

---

### 4. OPD Sample Collection (`connected-lab-ui.js` & `orders-samples.js`)

| Step / Rule | Required Workflow | Current Actual Workflow | Classification | Missing Steps | Incorrect Steps | Unnecessary Steps | Observed Clicks | Recommended Simplified Workflow | Est. Clicks | Required Checks That Must Remain | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **4.1 Direct Lab OPD Queue (No Nurse Involvement)** | Simulated Doctor Order → Laboratory Collection Queue → Patient Arrives → Direct Lab Draw | `Flow B · OPD Pending Sample Collection` routes `careSetting === "OPD"` orders (`ORD-SH-1003`, `ORD-SH-1004`) directly to Lab Technician (`NurseLabFlow` filters `.filter(o => o.careSetting === "IPD")` cleanly!) | `MATCHED` | None (zero Nurse Portal involvement for OPD) | None | Duplicate OPD appointments also exist in `Orders -> Appointments` | 1 | Keep strict IPD vs OPD routing split (`careSetting`) | 1 | Nurse involvement excluded for OPD walk-ins | P1 |
| **4.2 Verify Patient, Confirm Test/Sample, Collect, Barcode, Specimen Eligibility** | Verify patient 2-ID, confirm test/tube, collect specimen, print barcode, verify specimen eligibility | `openOpdCollectModal` verifies test/tube & prints barcode (`labCollectOpdSample`), automatically advancing to `Processing` | `PARTIALLY MATCHED` | Explicit `Patient Arrived / Check-In` toggle & separate pre-analytic eligibility check when bypassing `Sample Verification` | **`#opdIdCheckName` & `#opdIdCheckDob` in `connected-lab-ui.js:449-453` are PRE-CHECKED (`opdPrechecked: true`)** | Extra `Close` on auto-opened Barcode modal | 3 | Uncheck `#opdIdCheck*`, include `Patient Arrived` & explicit specimen adequacy check inside OPD Collect | 3 | Unchecked 2-ID + test/tube confirmation + barcode print | **P0** |
| **4.3 OPD Processing → QC → Result Entry → Verification → Publish** | Analytical processing, QC pass, entry, pathologist sign-off, publish | `ConnectedLabUI` handles entry & publish (`SharedLabFlow`), whereas `TestingResultsModule` handles full QC-gated processing & Pathologist sign-off | `PARTIALLY MATCHED` | Strict QC Pass check & Pathologist `canVerifyResults` check missing on `ConnectedLabUI` OPD flow (`connVerifyBlockedForPhleb: false`) | Phlebotomy Tech / MLS can trigger `verify_publish` on connected OPD orders (`ORD-SH-1008`) | Two separate result verification queues (`ConnectedLabUI` top panel vs `TestingResultsModule` bottom table) | 4 | Route OPD connected orders through `TestingResultsModule` QC + Pathologist verification gates | 4 | QC Pass prerequisite & Pathologist-only verification | **P0** |

---

### 5. Laboratory Report Workflow (`orders-samples.js`, `testing-results.js`, `dashboard.js`, `connected-lab-ui.js`)

| Requirement | Required Behavior | Current Actual Behavior | Classification | Missing Steps | Incorrect Steps | Unnecessary Steps | Observed Clicks | Recommended Simplified Workflow | Est. Clicks | Required Checks That Must Remain | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **5.1 Eight Basic Workspaces Present** | Confirm: 1. Lab Dashboard, 2. Test Orders, 3. Sample Collection, 4. Sample Management, 5. Test Processing, 6. Result Entry, 7. Result Verification, 8. Final Reports | All 8 workspaces exist & render across `Dashboard`, `Orders & Queue`, `Samples`, `Testing & Results`, `Final Reports` (plus Safety, Operations, Consent, Settings preserved) | `MATCHED` | None | None | **Dual UI rendering**: `ConnectedLabUI` mounts extra connected tables on top of standard tables (`hasTwoOrdersTables: true` confirmed live) | 1/tab | Keep all 8 workspaces + existing extra modules, merge duplicate Connected vs Core order tables into one source indicator badge (`IPD Nurse` vs `OPD Lab`) | 1/tab | Preserve Rejection, QC, Critical Alerts, Inventory, and Compliance modules | P1 |
| **5.2 Continuous Simplified 10-Step Workflow** | Accept → Details & Charges → Print Order → Collect → Receive/Verify → Processing & QC → Enter Results → Pathologist Review → Publish → Download PDF | `OrdersSamplesModule._renderOrderWorkspace` (`orders-samples.js:3124-3220`) + `TestingResultsModule` implement ALL 10 continuous stages, 1 stage primary action, automatic order/patient context preservation, and post-signoff `View / Print / Download Signed PDF` modal (`phase2_lab_test.js` verified) | `MATCHED` | None on Core LIS (`OrdersSamplesModule` + `TestingResultsModule`) | On `ConnectedLabUI` orders (`ORD-SH-*`), stage order lacks Details/Charges & Print Order step and skips Pathologist gate | Switching to `ConnectedLabUI` banner vs `Orders` table | 9–10 continuous | Route all orders through `_renderOrderWorkspace` with IPD Nurse collection sync | 8–9 | Sample rejection/recollection, QC gating, 2-ID verification, Pathologist digital sign-off | P1 |
| **5.3 Sample Rejection, Recollection, QC & Verification Restrictions** | Enforce Rejected guard, recollection trigger, QC Pass gate, Pathologist-only verification | Verified in `phase2_lab_test.js`: `auth.js:280` MFA fixed; `markSampleReceived`/`moveSampleToTesting` block `Rejected`; `assertQcAllows` blocks `Not Started`/`Failed` QC; `canVerifyResults` enforced in `TestingResultsModule` — **EXCEPT bypassed in `ConnectedLabUI`** (`audit_7_areas.js`) | `PARTIALLY MATCHED` | Enforcement of `canVerifyResults` and QC gate on `ConnectedLabUI.labVerifyResult` / `ConnectedLabUI` modals | Non-pathologist can execute `verify_publish` on `ORD-SH-*` via `ConnectedLabUI` | None | N/A | Enforce `Auth.getCurrentUser().canVerifyResults` inside `ConnectedLabUI.openResultVerificationModal` & `confirmResultVerify` + add QC check | N/A | Strict MFA, QC gates, Pathologist-only verification, Rejection/Recollection audit | **P0** |

---

### 6. Medical Director Workflow (`medical-director-portal/js/*`)

| Item / Responsibility | Required Capability | Current Actual Behavior | Classification | Missing Steps | Incorrect Steps | Unnecessary Steps | Observed Clicks | Recommended Simplified Workflow | Est. Clicks | Required Checks That Must Remain | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **6.1 Reference Visual Comparison** | Compare existing Medical Director Portal with both supplied reference images | **External reference images are not present in `s:\medora` or attached to this prompt** | `NOT VERIFIED` | Cannot inspect external unattached reference images visually | Cannot confirm pixel/card fidelity without images | N/A | N/A | Supply/attach both reference PNGs if visual pixel parity check is required | N/A | Dark sidebar / white header / monochrome design tokens | P2 |
| **6.2 Login, Mandatory MFA, Settings, Support, Logout** | Login, MFA (strict), Settings, Support, Logout | Tested live (`phase4_mdir_test.js`): Login + `#mfaOtpInput` mandatory MFA works, Settings (Profile/Notifications locked critical ON/Security/Defaults/Audit) & simulated Support Ticket & Logout work cleanly (`medora_medical_director_auth_session` cleared) | `MATCHED` | None (Settings/Support simulated locally) | None | None | 3 login, 2 logout | Keep strict MFA without skip option | 3 | Mandatory MFA, critical alert lock, `mfaVerified:true` handler guard | P1 |
| **6.3 Dashboard, Safety Alerts, Clinical KPIs & Facility Scoping** | Executive governance summary scoped to facility; critical safety alerts non-dismissible | Verified (`MDIR_FACILITY_SCOPED_COUNTS` PASS): Critical safety banner + drawer (`dashboard.js`), `getDashboardCounts()` now filters by active facility, safe zero-denominator KPIs (`N/A`) | `MATCHED` | None | Note: direct page tables on Approvals/Incidents still list cross-facility rows if mixed facilities added (`minor`) | None | 1–2 | Add facility filter inside secondary page lists if multi-facility records grow | 1 | Non-dismissible critical alerts, approved-only KPI inclusion | P2 |
| **6.4 Pending Clinical Approvals (Approve / Reject / Request Changes)** | Review Care Plans, High-Risk Meds, Workflows; Approve/Reject/Revision with governance attribution; pagination at scale | Verified (`MDIR_DUPLICATE_APPROVE_BLOCKED`, `MDIR_APPROVALS_FILTERS_PAGINATION` PASS): signature checkbox + >=8-char rejection/revision reason, immutable snapshot, duplicate `Approve` blocked, `55+` rows paginated (25/page) | `MATCHED` | None | None | Opening full workspace page when approving standard single item | 3 | Keep signature + reason enforcement; optional quick-summary preview in table | 3 | Governance attribution, >=8-char reason, post-approval modification re-review | P1 |
| **6.5 Clinical Policies/Protocols & Version Publication** | SOP/Protocol review, version approval, publish approved-only guidelines | `approvals-policies-audits.js` & `data.js:1496-1580`: Drafts cannot publish directly; only `Approved` version publishes and marks prior version `Superseded` | `MATCHED` | None | None | None | 3–4 | Keep current versioned review/publish flow | 3–4 | Approved-only publish gate & Draft isolation | P1 |
| **6.6 Clinical Audits, Incidents, RCA, CAPA Approval & Monitoring** | Audits (read-only evidence) + Follow-Up; Incident review + RCA + CAPA approval + Closure separation + CAPA overdue alerts | Verified (`MDIR_AUDIT_INLINE_FOLLOWUP`, `MDIR_FOLLOWUP_PREPOPULATED`, `MDIR_INCIDENTS_LOADED` PASS): inline `+ Create Follow-Up` inside Audit Drawer, read-only source audits/incidents, CAPA != Closure, `CAPA Overdue` badge surfaced | `MATCHED` | None | None | Separate RCA vs CAPA sub-tabs could allow jump button (present) | 2 follow-up, 3 CAPA | Keep current simplified workspace | 2–3 | Read-only source audits & incident reports, CAPA distinct from Closure | P1 |
| **6.7 Department Performance, Quality Improvement, Governance Reports & Exceptional Access** | Monitor 9 depts (`Needs Attention`), QIP/KPI outcomes, Governance PDF/CSV reports (approved data only), Dual-approved Temporary Exceptional Access | Verified (`MDIR_DEPT_ATTENTION_FILTER` PASS): `Needs Attention Only` toggle on 9 depts, QIP & Outcome monitoring, PDF 1.4 & CSV export excluding draft/unapproved data, Dual-approval Exceptional Access with auto-expiry preserved (`access-incidents.js`) | `MATCHED` / `SIMULATED` | None (Dept feeds & 2nd dual approver cleanly simulated) | None | None | 2–3 | Keep Exceptional Access dual-approval untouched | 2–3 | Dual independent approval + 8-char reason + automatic expiry + exclusion of unapproved data from PDFs | P0 |

---

### 7. Expanded HR & Payroll Scope (`hr-payroll-portal/` — All 15 Sidebar Modules & Sub-Features)

| Module / Sub-Feature | Required Scope | Current Actual Implementation | Classification | Missing / Incomplete Elements | Incorrect / Risky Behavior | Observed Clicks | Recommended Simplification / Policy Location | Est. Clicks | Required Checks | Priority |
|---|---|---|---|---|---|---|---|---|---|---|
| **7.1 Seven Requested User Roles** | Support 7 distinct HR/Finance/Mgr/MD/Employee roles | Verified in `audit_7_areas.js`: `HR Admin`, `Payroll Officer`, `HR Exec`, `Payroll Approver`, `Dept Manager`, `Med Director`, `Employee` (`roleCount: 7`) | `MATCHED` | None (prototype RBAC enforced via capability flags) | No failed-login lockout after repeated bad attempts (`P2`) | 2–3 login | Add simple 5-attempt cooldown if needed | 2–3 | Role authority gating (`canApprovePayroll`, `canViewCompensation`, self-approval blocks) | P1 |
| **7.2 Recruitment Job Creation & Dept/HR Hiring Approvals** | Job requisition + Department Manager approval → HR approval & posting | `recruitment-exit.js:111-169` creates jobs (`"Pending Department Approval"`) + `approveJob` posts | `PARTIALLY MATCHED` | Distinct **2-step Department Manager Approve → HR Final Approve & Post** handler | `approveJob` jumps straight from `"Pending Department Approval"` to `"HR Approved (Posted)"` with 1 click (`canApproveRecruitment`) | 2–3 | Add intermediate `Department Approve` step when `approvalStatus === "Pending Department Approval"` | 3 | Authorized role gating (`Dept Manager` -> `HR Admin/Exec`) | P1 |
| **7.3 Candidate Pipeline, Offer Acceptance & Onboarding (Existing MPI vs New Registration)** | Track stages → Offer Accepted → Start Onboarding → Option 1 Link Existing MPI or Option 2 Register First-Time Identity (when approved) | Full 9+ stage pipeline + Offer Accepted + `Start Onboarding` CTA on row (`recruitment-exit.js:95`) + `initOnboarding()` Option 1 Existing MPI lookup & Option 2 New Registration (`staff-licences.js:401+`) | `MATCHED` / `SIMULATED` | None (MPI registry simulated cleanly) | None | 2–3 | Keep pre-filled candidate details flow | 2–3 | Duplicate identity checks, authority gating for new MPI registration | P1 |
| **7.4 Employment Details, Contract History & Unified Employee Profile** | Employment details, 6 contract types, contract version history, unified employee view | `Employment Management` (`recruitment-exit.js:318+`) + `openEmployeeDrawer` unified **8 inline tabs** (`Overview & Employment`, `Contract`, `Licence & CPD`, `Compensation`, `Payment Details`, `Documents`, `Attendance & Leave`, `Duty Roster`) verified in `phase3_hr_test.js` | `MATCHED` | None | None | 1 Inspect + 1 tab | Keep 8-tab Unified Employee Drawer as central record hub | 2 | RBAC hiding compensation/docs from unauthorized roles | P1 |
| **7.5 Compensation History, Effective Dates & Nine Compensation Models** | Track effective-dated history + calculate all **9 compensation models** | History + effective dates work (`comp-ess-docs.js:80-170`); `COMP_MODELS` lists all **9** models + dynamic Base/Rate field toggling works (`phase3_hr_test.js`) | `PARTIALLY MATCHED` | **4 models fail calculation in `DataStore.computeCompensation()`** (`audit_7_areas.js` live probe!) | `"Per-Procedure Fee"`, `"Fixed Retainer"`, `"Revenue Sharing"` return **`0`** (`data.js:1444` lacks formula branches); `"Fixed Monthly Salary"` & `"Combination Compensation"` only work if mapped on modal save (`raw === 0`) | 3 | Add explicit branches in `computeCompensation` for `Fixed Monthly Salary`, `Fixed Retainer`, `Per-Procedure Fee`, `Revenue Sharing`, and normalize `"Combination Compensation"` (`data.js:1444`) | 3 | Non-negative clamping + locked finalized snapshot isolation | **P0** |
| **7.6 Bank/Tax Docs, Licence Verification/Reminders, CPD & Pharmacy Council Sync** | Bank & Tax doc types, licence deadlines & reminders, CPD verification, Pharmacy Council simulated reconciliation | Document categories include `"Bank Account Proof"` & `"Applicable Tax Documents"` (`staff-licences.js:116-117`); actual licence expiry tracking, reminders, CPD verification, & simulated Pharmacy Council sync (+ retry) verified | `SIMULATED` | None | None (Pharmacy Council API simulated locally) | 2–3 | Surface Tax Doc missing warning alongside Bank unverified badge if payroll requires TIN | 2 | Exclude self-reported CPD from council-confirmed credits; mask bank account numbers | P1 |
| **7.7 Manual Payroll, Future Automated UI, Approvals, Payment Status, Payslips, Adjustments & Statutory Deductions** | Manual + Automated feed preview + Independent Approval + Finalize + Bank Payment Status + PDF Payslips + **Post-Final Adjustment** + Statutory Deduction UI | Manual Workspace (`payroll.js`), `Exceptions Only` filter, `finalizeRun` Approved gate (`phase3_hr_test.js`), `Technology-Integrated Mode` simulated UI, Bank Export masking & readiness, `%PDF-1.4` Payslips, Configurable Deduction Rules modal (`payroll.js:88`) ALL work | `PARTIALLY MATCHED` | **Finalized Payroll Adjustment / Supplementary Delta Run workflow is MISSING** (`MISSING` feature; locked runs are read-only with no reversal/adjustment run flow) | Direct `computeCompensation` gaps on 4 comp models affect payroll calculations for staff using those 4 models | 4–6 | Add explicit **Create Post-Finalization Adjustment Run** modal/action for Finance/HR Approvers once policy is approved; do NOT unlock historical snapshots | 4 | `run.status === "Approved"` before Finalize, unverified bank exclusion, audit-logged deduction rules (never invent official Ghana rates) | **P1** |
| **7.8 Attendance Methods, Corrections & Productivity Metrics** | GPS/Biometric/Manual clock-in, audited corrections, productivity metrics (`dispensing excluded by default`) | Verified (`HR_ATTENDANCE_DEFAULT_EXCEPTIONS` PASS): opens on `Attendance Exceptions` tab by default; supports GPS, Biometric, Manual + audit correction trail & productivity tab | `SIMULATED` | None | None | 2 | Keep `Exceptions` default tab | 2 | Deduplicate attendance feeds; keep dispensing excluded from pay unless policy overridden | P1 |
| **7.9 Duty Roster, Shift Assignment & Swaps, Preferences, Coverage, Manager Approval, On-Call & Constraint Configuration** | Dept-wise roster, shifts + swaps, staff preferences, coverage alerts, manager approval, on-call heartbeat, + accessible policy config location (since visible `Scheduling Rules` tab was removed) | Dept-first roster (`duty`, `generate`, `oncall`), conflict/shortage detection + replacement finder (`rostering-attendance-leave.js`), `On-Call` linked to Heartbeat (`SIMULATED`) work; `saveConstraints` (`2054`) & 3-tier engine work in background | `PARTIALLY MATCHED` | **1. Dedicated Employee-Initiated Shift Swap Request → Partner Accept → Manager Approve workflow is MISSING** (only manual shift edit with free-text swap note); **2. `Scheduling Rules` editor is unreachable in UI** (`HR Settings -> HR & Payroll Defaults` only shows read-only defaults); **3. Separate Manager Submit vs Roster Approval step** (currently 1-click Publish) | None (background Tier 1/2/3 constraint engine preserved) | 2–4 | **Recommended Config Location:** Place an authorized `Roster Constraints & Policies` modal/section inside **HR Settings → HR & Payroll Defaults** (gated to `HR Admin` / `Dept Manager`), keeping **Shift & Duty Roster** cleanly at 3 tabs! Add lightweight Shift Swap Request tab/drawer | 2–3 | Tier 1 hard rest/weekly hours rules cannot be overridden by Tier 3 preferences; expired-licence & on-leave staff excluded | **P1** |
| **7.10 Leave Application, Manager Approval & Staffing Impact + Overlap Prevention** | Apply leave (self & HR), check balance & overlapping dates, show roster shift + peer overlap impact before approval | Verified (`HR_LEAVE_OVERLAP_BLOCKED` PASS): overlapping dates blocked, self-approval blocked (`My Leave` + `Simulate Manager Approve`), Leave Review drawer displays Balance, Peer Dept Leave Overlaps, AND Roster Shift Staffing Impact (`rostering-attendance-leave.js:3213-3235`) | `MATCHED` | None | None | 2–3 | Keep unified Leave Review drawer as-is | 2–3 | Block self-approval & insufficient balance & overlapping dates; preserve shifts on leave | P0 |
| **7.11 Documents (Verification & Version History), ESS, Exit & Clearance** | 9+ doc categories, version replacement, verification cycle, ESS self-service (`payslips`, `leave`, `attendance`, `profile`), Exit clearance checklist & resignation upload | Verified in `comp-ess-docs.js`, `staff-licences.js`, `recruitment-exit.js`: Document upload/replace/versions/verify/archive (`1 MB` LocalStorage + IndexedDB), full ESS tabs (profile, roster, leave, payslips), 4-step Exit & Clearance (`itAccess`, `financeSettlement`, `clinicalAssets`, `hrExitInterview`) + withdrawal | `MATCHED` | None (Browser `localStorage`/IndexedDB prototype storage limit documented) | None | 2–4 | Add `Download All Onboarding Docs` bundle later if needed | 2–4 | Access-level gating, resignation document preservation, clearance gate before final exit | P1 |
| **7.12 HR Reports, Payroll Reports, Compliance Reports, Operational Reports & PDF/Excel/CSV Export** | 4 report families + PDF, Excel, and CSV export | `reports-admin.js` has Payroll Summary, Attendance, Licence Compliance, Roster Conflict + Print, **CSV**, & **PDF 1.4** | `PARTIALLY MATCHED` | **1. Excel (`.xlsx` / `.xls`) Export is MISSING**; **2. Dedicated Operational HR Headcount / Turnover / Recruitment Funnel report** missing from Reports dropdown | Reports only export CSV and PDF, not Excel | 2 | Add Excel-compatible `.xls`/XML Spreadsheet or SheetJS export alongside CSV/PDF + add `"HR Headcount & Leave Utilization"` report option | 2 | Facility scoping & sensitive salary masking rules | P2 |

---

### 8. Final Consolidated Audit Summary Across All 7 Areas

#### A. Requirements Already Matching (`MATCHED` / `SIMULATED` — Ready as Prototype Baseline)
- **Nurse Shift Handover:** Ward/department/shift selection, simulated HR roster check, unavailable nurse → Charge Nurse escalation & assignment, patient-wise SBAR/snapshot prep, clarification & discussion loop, Charge Nurse approval gate, assignment ownership transfer & audit log (`1.1–1.6, 1.9`).
- **Nurse Lab Authorization & Chain:** All 3 authorization branches (`Path A` Existing Order, `Path B` Standing Protocol, `Path C` Request Doctor Order blocking unauthorized draw until Simulated Doctor Approval) + Barcode, Handover Dispatch, Tracking & MD Notification audit (`2.2–2.4`).
- **OPD Routing Separation:** Strict exclusion of Nurse Portal for OPD walk-in orders (`4.1`).
- **Laboratory Core 8 Workspaces & Continuous Workflow:** All 8 workspaces (`Lab Dashboard` → `Final Reports`) + 10-step continuous `OrderWorkspace` with Charges, Print Order, QC gating (`assertQcAllows`), Pathologist-only verification in `TestingResultsModule`, post-signoff View/Print/PDF CTA, & consolidated Inventory request (`5.1, 5.2`).
- **Medical Director Portal:** Mandatory MFA, Login/Logout/Settings/Support, Facility-scoped Dashboard KPIs & Alerts, Approvals with duplicate-Approve block & 25/page pagination, Versioned Policies/SOPs (approved-only publish), Audits + inline pre-populated Follow-Ups, Incidents/RCA/CAPA separation + CAPA Overdue flags, 9-Department Oversight (`Needs Attention Only`), QIP/KPIs, Reports (approved-only PDF/CSV), and Dual-Approval Exceptional Access (`6.2–6.7`).
- **HR & Payroll Core:** 7 User Roles (`7.1`), Candidate Pipeline & Onboarding with Existing/New MPI registration (`7.3`), Unified 8-tab Employee Drawer (`7.4`), Licence/CPD/Pharmacy Council Simulated Reconciliation (`7.6`), Attendance Exceptions default + Simulated GPS/Biometric/Productivity (`7.8`), Leave Workflow + Balance + Overlap Block + Staffing Impact (`7.10`), Documents + Versioning + ESS + Exit/Clearance (`7.11`).

#### B. Requirements Partially Matching (`PARTIALLY MATCHED`)
1. **Nurse Split Handover UI Isolation & Pre-Checked Ack (`1.7, 1.8`)** — Backend per-nurse tracking works, but `#ackCheckPatients/#ackCheckCritical/#ackCheckTasks` are pre-checked (`checked`) and incoming UI renders all patients together without scoping checklist to each receiving nurse's assigned subset.
2. **Pre-Checked 2-ID Boxes in Nurse IPD (`2.1, 3.1`) & Lab OPD (`4.2`) Collection** — `#nurseIdCheckName/#nurseIdCheckDob/#nurseFastingCheck` and `#opdIdCheckName/#opdIdCheckDob` default to `checked`.
3. **ConnectedLabUI Parallel Lab Pipeline Restrictions (`3.2, 4.3, 5.3`)** — Core LIS (`OrdersSamplesModule` + `TestingResultsModule`) enforces QC and Pathologist gates, whereas `ConnectedLabUI` bypasses QC execution & `canVerifyResults` and renders duplicate tables on `Orders` & `Reports`.
4. **HR Hiring Two-Stage Approval (`7.2`)** — `approveJob` skips separate Department Manager sign-off step (`Pending Department Approval` → directly `HR Approved (Posted)`).
5. **HR Nine Compensation Models (`7.5`)** — 9 models exist in dropdown (`COMP_MODELS`), yet `DataStore.computeCompensation()` returns `0` for `Per-Procedure Fee`, `Fixed Retainer`, `Revenue Sharing`, and raw `Fixed Monthly Salary` / `Combination Compensation`.
6. **HR Rostering Shift Swaps, Two-Step Approval & Hidden Rules Config (`7.9`)** — Background 3-tier constraint engine exists, but `Scheduling Rules` config has no authorized location inside `HR Settings`, Shift Swap lacks request/accept/approve flow, and Manager Submit vs Final Publish are combined.
7. **HR Reports Export (`7.12`)** — Exports Print, CSV, and PDF 1.4 only; lacks Excel export and an aggregate HR Headcount/Recruitment report.

#### C. Missing Functionality (`MISSING`)
1. **HR Finalized Payroll Post-Final Adjustment / Delta Correction Workflow (`7.7`)** — No adjustment/retro-pay run mechanism exists once a payroll run reaches `Finalized` lock.
2. **HR Excel Export Format (`7.12`)** — `.xlsx` / `.xls` export absent from `ReportsAdminModule`.
3. **HR Employee-Initiated Shift Swap Request & Approval Workflow (`7.9`)**.
4. **HR Authorized Scheduling Policy Config UI inside `HR Settings -> HR & Payroll Defaults` (`7.9`)**.

#### D. Critical & High-Priority Existing Defects Found in Current Prototype
1. **`P0` ConnectedLabUI Authorization Bypass (`connected-lab-ui.js:726-784`, `shared-lab-flow.js`):** Any non-pathologist (e.g., Phlebotomy Tech with `canVerifyResults: false`) can verify & publish connected `ORD-SH-*` lab results without Pathologist credentials or QC Pass verification (`audit_7_areas.js`: `connVerifyBlockedForPhleb: false`).
2. **`P0` Compensation Calculation Zeroing (`hr-payroll-portal/js/data.js:1444-1454`):** Calling `DataStore.computeCompensation()` with `"Per-Procedure Fee"`, `"Fixed Retainer"`, `"Revenue Sharing"`, or unmapped `"Fixed Monthly Salary"` / `"Combination Compensation"` returns `grossPay = 0` (`audit_7_areas.js` verified live).
3. **`P0` Pre-Checked Clinical Safety Confirmations:** Patient 2-ID & Fasting checkboxes in `nurse-lab-flow.js:604-617` and `connected-lab-ui.js:449-453`, and all 3 Handover Acknowledgement checkboxes in `shift-handover.js:1474-1476` are pre-checked (`checked`), weakening active clinician verification.
4. **`P1` Duplicate Laboratory Order Tables (`connected-lab-ui.js` vs `orders-samples.js`):** Rendering two separate order tables (`#connectedOrdersHost` + `#ordersTableContainer`) creates split state (`ORD-SH-*` vs `ORD-2026-*`).
5. **`P1` Split Handover Patient UI Isolation:** Nurse A and Nurse B both view all snapshot patients rather than scoped "My Assigned Patients" checkboxes during `Awaiting Acceptance`.

#### E. Unverified Requirements (`NOT VERIFIED`)
1. **Medical Director Portal Visual Parity Against Both Supplied Reference Images (`6.1`)** — Reference image files were not bundled in `s:\medora` or attached inline in this session; functional behavior matched via code + Playwright (`8/8` checks), but visual pixel/layout match to those external reference images remains `NOT VERIFIED`.
2. **Cross-Session Multi-Tab Conflict Locking:** Client-side `localStorage` cache overwrite protection between two simultaneous open browser tabs remains an architectural prototype boundary (requires backend/WebSockets later).

#### F. Top Recommended Simplifications (Preserving All Mandatory Safety Checks)
1. **Laboratory Unification:** Route `ORD-SH-*` connected IPD/OPD orders directly into the single unified `OrdersSamplesModule` / `TestingResultsModule` pipeline so staff see 1 table (with `IPD Nurse` vs `OPD Lab` badge), 1 continuous 10-step Order Workspace, and strict QC + Pathologist gates everywhere.
2. **Nurse Split Handover:** Scope `_renderIncomingTab` so each receiving nurse sees only her assigned patients as actionable checkboxes (with other nurses' patients shown read-only), and remove `checked` attributes from all 3 ack checkboxes + `openCollectModal` 2-ID boxes.
3. **HR Settings Consolidation:** Place editable `Tier 1 / Tier 2 Roster Constraints` inside `HR Settings -> HR & Payroll Defaults` (Admin-gated) so `Shift & Duty Roster` remains clean with its 3 simplified tabs (`Duty Roster`, `Schedule Generation`, `On-Call Schedule`).

#### G. Product-Owner Decisions Required Before Remediation Sprint
1. **Compensation Formulas (`Fixed Retainer`, `Revenue Sharing`, `Per-Procedure Fee`):** Confirm exact prototype calculation rules (e.g., does `Revenue Sharing` compute `% * billedRevenue`, and does `Fixed Retainer` pay flat monthly base?).
2. **Post-Finalization Payroll Adjustments:** Decide whether adjustments create a separate `"Supplementary Adjustment Run"` linked to the original finalized run or credit/debit next month's draft run.
3. **Ghana Statutory / Regulatory Defaults Notice:** Confirm prototype income tax / SSNIT / Act 857 default placeholders remain clearly labeled as configurable demo values until legal policy parameters are supplied.
4. **Medical Director Reference Images & Consolidated Word/PDF Spec:** Supply the two Medical Director reference image files if a visual pixel-level comparison (`Section 6.1`) is still required.


---

# HUMAN FACTORS, REAL-WORLD RISK & WORKFLOW SIMPLIFICATION REVIEW

> **Audit Date:** 2026-12-07  
> **Scope:** Strictly Read-Only Human Factors, Real-World Risk & Workflow Simplification Audit (Zero source code or seed dataset modifications made).  
> **Execution Verification:** Live Playwright DOM & workflow interaction across running portals (`http://localhost:8001`–`8004`) supplemented by direct inspection of current `*.js` / `*.html` files and verified Parts I–IV evidence where unchanged.  
> **Single-Hospital Baseline:** All 4 portals operate as single-hospital deployments (`City General Hospital`, `City General Hospital Lab`, `Korle Bu Medora Clinic`, `Medora Teaching Hospital — Accra`), with zero active header facility switchers (`hasFacilitySelect: false`), though residual `"Medora Medical Center"` records remain in Nurse seed files.  
> **Note on Missing Portals:** Doctor Portal, Reception & Registration Portal, Pharmacy Portal, Imaging Portal (RIS/PACS), Patient Portal, Billing & Finance Portal, Hospital Administrator Portal are NOT implemented in `s:\medora` and are classified `NOT APPLICABLE` (not built or simulated outside existing portals).

## Section A — Complete Portal Inventory

| Portal | Authoritative Source | Excluded Copies / Mirrors | Supported Roles | Sidebar Items | Discovered Modules & Internal Tabs | Hospital Context | Task Coverage |
|---|---|---|---|---:|---|---|---|
| **Nurse Portal** | [nurse-portal/](file:///s:/medora/nurse-portal/index.html) | Root mirrors ([index.html](file:///s:/medora/index.html), `js/`, `css/`), [nurse-portal-live/](file:///s:/medora/nurse-portal-live/index.html), `*.zip` (excluded) | Registered Nurse (`NUR-1024`, Sarah Johnson), Simulated Charge Nurse (`NUR-1088` in `#shift-handover`), Multi-nurse receivers (`NUR-1042`, `NUR-1031` in Shift Handover) | 11 | 1. Dashboard (`#dashboard`), 2. Tasks & Inpatient (`#tasks-inpatient`), 3. Patients & Records (`#patients`), 4. Clinical Care (`#clinical-care`), 5. Lab Orders (`#medication-laboratory`), 6. Care Plans & Monitoring (`#care-monitoring`), 7. Messages & Alerts (`#messages-alerts`), 8. Critical Alerts & Escalations (`#critical-alerts`), 9. Consent Management (`#consent`), 10. Settings (`#settings`), 11. Help & Support (`#help`) + Secondary views (`#patient-detail`, `#shift-handover`, `#my-duty-roster`) <br><br> **Tabs/Workspaces:** `Tasks & Inpatient` (My Tasks, Doctor Orders, Admissions & Inpatient, Discharge), `Clinical Care` (Vital Signs, Ward Med Round), `Lab Orders` (Lab Collection Tasks, Pending Collection, Sample Handover, Collection History, Lab Results & Reports), `Care Plans & Monitoring` (All Care Plans, Active Plans, Care Programs), `Shift Handover` (Outgoing Handover, Incoming Handover, Handover History), `Patient Detail` (Overview, Tasks & Updates, Notes & Updates, Medications & Vitals, Lab Orders, Care Plan & Visits, Going Home), `Settings` (Profile Settings, Leave & Holidays, Notification Preferences, Language, Change Password, Audit Log, Logout), `My Duty Roster` (Schedule Alerts, Table/Calendar + Date presets) | `City General Hospital` (Header switcher removed; residual `"Medora Medical Center"` records & `hospitalSelect` guide text remain in [data.js](file:///s:/medora/nurse-portal/js/data.js) / [app.js](file:///s:/medora/nurse-portal/js/app.js)) | NURSE TASK 01 – NURSE TASK 22 (22 tasks) |
| **Laboratory Portal** | [laboratory-portal/](file:///s:/medora/laboratory-portal/index.html) | None (standalone active directory) | Pathologist (`LAB-2001`), Medical Lab Scientist (`LAB-2042`), Phlebotomy & Accessioning Tech (`LAB-2088`) | 11 | 1. Dashboard (`#dashboard`), 2. Patients & Care (`#patients-care`), 3. Orders & Queue (`#orders-queue`), 4. Samples (`#samples`), 5. Testing & Results (`#testing-results`), 6. Reports & Catalogue (`#reports-catalogue`), 7. Inventory & Billing (`#operations`), 8. Messages & Alerts (`#communications`), 9. Consent Management (`#consent`), 10. Settings (`#settings`), 11. Help & Support (`#help`) + Profile `#my-duty-roster` <br><br> **Tabs/Workspaces:** `Orders & Queue` (Lab Orders, Work Queue, Appointments — plus duplicate `ConnectedLabUI` orders table), `Samples` (**4 tabs**: Pending Collection (OPD), Receiving & Verification, Rejection & Recollection, Tracking & Storage), `Testing & Results` (Test Processing, Result Entry, Result Verification), `Reports & Catalogue` (Laboratory Reports, Operational Reports, Test Catalogue), `Inventory & Billing` (Inventory Requests, Billing Status Read-Only), `Messages & Alerts` (Doctor Chat, Patient Comms, Notifications, Critical Results, Clinical Alerts), `Consent` (5 status tabs), `Settings` (6 tabs — Printers & Reports removed) | `City General Hospital Lab` (Single-hospital mode active; `hasFacilitySelect=false`) | LAB TASK 01 – LAB TASK 23 (23 tasks) |
| **HR & Payroll Portal** | [hr-payroll-portal/](file:///s:/medora/hr-payroll-portal/index.html) | None (standalone active directory) | 7 Roles: `HR Admin` (`HR-1001`), `Payroll Officer` (`HR-1002`), `HR Exec` (`HR-1003`), `Payroll Approver` (`HR-1004`), `Dept Manager` (`MGR-1001`), `Med Director` (`DIR-1001`), `Employee` (`EMP-USER-1`) | 15 | 1. Dashboard (`#dashboard`), 2. Recruitment & Hiring (`#recruitment`), 3. Staff Directory (`#staff`), 4. Employment Management (`#employment`), 5. Licence & CPD Compliance (`#licences`), 6. Compensation & Salary (`#compensation`), 7. Payroll Management (`#payroll`), 8. Attendance Management (`#attendance`), 9. Shift & Duty Roster (`#rostering`), 10. Leave Management (`#leave`), 11. Document Management (`#documents`), 12. Reports & Analytics (`#reports`), 13. Employee Self-Service (`#ess`), 14. Exit & Clearance (`#exit`), 15. Settings (`#settings`) + Profile `#my-duty-roster` & Unified 8-tab `#hrDrawerOverlay` <br><br> **Tabs/Workspaces:** `Recruitment` (Candidate Pipeline, Job Requisitions), `Payroll` (Payroll Runs, Bulk Payroll Workspace, Tech-Integrated Mode, Payslips), `Attendance` (Attendance Exceptions [default], Records, Productivity), `Shift & Duty Roster` (3 views: Duty Roster, Schedule Generation, On-Call Schedule), `Leave` (Leave Requests, My Leave, Leave Calendar, Leave Balances), `ESS` (5 tabs), `Exit` (Resignation List, Clearance & Handover), `Settings` (5 tabs), `Unified Employee Drawer` (8 tabs) | `Korle Bu Medora Clinic` (Single-hospital mode active; `hasFacilitySelect=false`) | HR TASK 01 – HR TASK 30 (30 tasks) |
| **Medical Director Portal** | [medical-director-portal/](file:///s:/medora/medical-director-portal/index.html) | None (standalone active directory) | Medical Director (`MDIR-001`), Deputy Medical Director (`MDIR-002`) — mandatory 6-digit OTP MFA (no Skip button) | 11 | 1. Dashboard (`#dashboard`), 2. Clinical Approvals (`#approvals`), 3. Protocols & Guidelines (`#policies`), 4. Clinical Audits (`#audits`), 5. Exceptional Access (`#access`), 6. Incidents & CAPA (`#incidents`), 7. Department Oversight (`#departments`), 8. Quality Improvement (`#quality`), 9. Governance Reports (`#reports`), 10. Settings (`#settings`), 11. Help & Support (`#help`) + Profile `#my-duty-roster` <br><br> **Tabs/Workspaces:** `Approvals` (Care Plans, High-Risk Medications, Clinical Workflows), `Policies` (SOPs, Clinical Protocols, Version Approvals, Published Guidelines), `Audits` (Audit Dashboard, Audit Reports, Follow-up Actions), `Exceptional Access` (All, Pending Dual Approval, Active Temporary, Expired/Rejected/Revoked), `Incidents & CAPA` (Incident Review, Root Cause Analysis, CAPA Approvals), `Quality` (Improvement Plans, KPI Tracking, Outcomes), `Settings` (5 tabs) | `Medora Teaching Hospital — Accra` (Single-hospital mode active; `hasFacilitySelect=false`) | MD TASK 01 – MD TASK 13 (13 tasks) |

---

## Section B — Real-World Task Results (All 88 Tasks — Exact Section 56 Format)

### NURSE TASK 01 (Nurse Portal — Dashboard & My Duty Roster)

- **TASK ID:** NURSE TASK 01
- **PORTAL:** Nurse Portal
- **MODULE:** Dashboard & My Duty Roster
- **USER ROLE:** Registered Nurse (New & Experienced)
- **REAL-LIFE SITUATION:** Nurse arrives at 07:00 AM for morning shift with 15 busy ward patients and wants shift timing, ward, supervisor, and her own assigned caseload.
- **USER OBJECTIVE:** Confirm today's scheduled shift, reporting supervisor, ward, and personal caseload immediately upon opening the portal.
- **CURRENT WORKFLOW:** Portal opens directly to `#dashboard` (no login gate); Today's Shift card was removed from home screen, `assignedToSarahInSeed` is `0`, so nurse sees all 12 facility patients and must open Profile (`#profilePillBtn`) -> `My Duty Roster` (`#my-duty-roster`) to view shift timings.
- **ACTUAL ACTIONS PERFORMED:** Opened `http://localhost:8001`; checked Dashboard KPIs, patient filter scope (`assignedNurseId === NUR-1024`), Shift Handover card at bottom (`#dashboardBottomHandoverCard`), then clicked Profile -> `My Duty Roster` and clicked Back.
- **ACTUAL OBSERVED OUTCOME:** Dashboard shows `Today's Nursing Workspace` (`Day Shift (07:00 – 15:30) · Ward: General Medicine & Ward 2 · City General Hospital`) in subtle subtitle text, displays 0 nurse-specific caseload filter in seed (`12` facility patients shown), omits reporting supervisor name on home, and requires navigating to `#my-duty-roster` for Section A Today's Shift card. Back button is properly hidden on Dashboard and restored from `#my-duty-roster`.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3 (0 to open portal, 2 to inspect My Duty Roster, 1 Back)
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Nurse cannot immediately filter "My Assigned Patients" (seed has `assignedNurseId` unset on initial load), reporting supervisor is absent from Dashboard header, and workstation has no nurse login/identity switch.
- **HUMAN MISTAKES THAT COULD OCCUR:** New nurse begins caring for another nurse's patient or works off wrong ward roster on shared workstation.
- **REAL-WORLD CONSEQUENCES:** Duplicated vitals/meds or missed care on unassigned ward patients; breach of shared-terminal accountability.
- **OBSERVED DEFECTS:** 1) Login-free direct access + Sign Out leaves `sessionStorage` authenticated (`NUR-UAT-001` still open); 2) `assignedToSarahInSeed === 0` (`DataStore` defaults all 12 patients without nurse assignment filter); 3) Reporting supervisor not shown on Dashboard.
- **POTENTIAL RISKS:** Shared ward PC attribution mismatch.
- **EXISTING SAFEGUARDS:** Back bar hidden on `#dashboard`; `#my-duty-roster` shows published-only HR roster distinct from attendance.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None on Dashboard
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Sign In / Confirm Active Nurse -> Compact top strip (`Day Shift 07:00-15:30 · Ward 2 · Charge Nurse: Preeti Desai`) + `My Assigned Patients` filter ON by default -> One-click `Today's Work`.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-01, CHG-NUR-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Separate prototype `Scheduled Roster` vs `Physical Check-in`; non-draft visibility rule.
- **RELATED REQUIREMENTS:** Sec 8, Sec 12, My Duty Roster spec
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** Confirm if ward nurses require an explicit Login/PIN switch on shared terminals.
- **EVIDENCE:** `audit_nurse_hf.js`: `hasTodaysShiftOnHome=false, assignedToSarahInSeed=0, totalPatientsInActiveHosp=12, hasLoginGate=false`.

### NURSE TASK 02 (Nurse Portal — Dashboard & Tasks & Inpatient Care (`#tasks-inpatient`))

- **TASK ID:** NURSE TASK 02
- **PORTAL:** Nurse Portal
- **MODULE:** Dashboard & Tasks & Inpatient Care (`#tasks-inpatient`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Morning shift load with overdue tasks, scheduled vitals, 6 due medications, doctor orders, and care activities.
- **USER OBJECTIVE:** Discover all urgent and overdue duties in one chronological priority queue.
- **CURRENT WORKFLOW:** Dashboard shows unified queue (`All (34)`, `Urgent / Overdue (6)`, `Medications Due (6)`, `Vitals Due (4)`) PLUS sidebar `Tasks & Inpatient` (2nd sidebar item) shows 3 sub-tabs (`My Tasks`, `Doctor Orders`, `Admissions & Inpatient`) where every row renders 7–8 buttons (`97` visible buttons total).
- **ACTUAL ACTIONS PERFORMED:** Navigated to `#tasks-inpatient`, switched sub-tabs, counted visible buttons (`97`), filters (`Type`, `Status`, `Priority`), and overdue badges.
- **ACTUAL OBSERVED OUTCOME:** Tasks & Inpatient loads 12 rows cleanly and highlights `Overdue` badges, but visual clutter is extreme (`97` buttons including 3 inline `Exception: Patient Refused / Equipment Unavailable / Requires Assistance` buttons per row), while eMAR & Lab Tasks remain separated into `#clinical-care` and `#medication-laboratory`.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–4
- **CURRENT SCREEN COUNT:** 1–3
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** Overwhelming inline button density (`97` visible buttons in `#tasks-inpatient`), plus nurse must remember 3 modules (`Tasks & Inpatient`, `Clinical Care -> Ward Med Round`, `Lab Orders`) to be sure nothing is overdue.
- **HUMAN MISTAKES THAT COULD OCCUR:** Clicking wrong inline Exception button next to `Update Status`; overlooking due medication or lab draw while clearing Nursing Tasks.
- **REAL-WORLD CONSEQUENCES:** Accidental exception marking without note or delayed dose/draw.
- **OBSERVED DEFECTS:** UI overload (`97` rendered buttons on 12 rows in `#tasks-inpatient`).
- **POTENTIAL RISKS:** High alert/task fatigue; mis-clicks under rush.
- **EXISTING SAFEGUARDS:** Distinct task types, `Overdue` / `High` badges preserved; non-dismissible clinical safety items.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** 3 inline `Exception: ...` buttons repeated on every table row (24–36 redundant buttons on screen)
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Dashboard Today's Priority Queue (with `Overdue` pinned top) + `#tasks-inpatient` keeping 1 Primary Row CTA (`Start` / `Complete`) and moving Exceptions/Handover into 1 `⋮ More` menu.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-03
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Distinct medication/vitals/order/lab categories; mandatory exception reason capture.
- **RELATED REQUIREMENTS:** Sec 10, Tasks & Inpatient 2nd sidebar placement
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json`: `#tasks-inpatient` `buttonCount: 97, tablesCount: 1`.

### NURSE TASK 03 (Nurse Portal — Patients & Records (`#patients` & `#patient-detail`))

- **TASK ID:** NURSE TASK 03
- **PORTAL:** Nurse Portal
- **MODULE:** Patients & Records (`#patients` & `#patient-detail`)
- **USER ROLE:** Registered Nurse (Newly Hired)
- **REAL-LIFE SITUATION:** Receive newly admitted patient PT-1099 (`Rahul Sharma`, Age 62, Bed 209-B) into Ward 2 while `PT-1001` (`Rahul Sharma`, Age 48, Bed 204-A) already occupies the same ward.
- **USER OBJECTIVE:** Open the exact right patient summary with MRN, bed, allergies, consent, pending doctor orders, and launch initial assessment.
- **CURRENT WORKFLOW:** Sidebar -> `Patients & Records` -> Search -> click `Details` -> opens `#patient-detail?id=...` which displays 4 top quick actions (`Start Assessment`, `Record Vitals`, `Medications`, `Tasks`) + `Add Note` + 7 sub-tabs (`Overview`, `Tasks & Updates`, `Notes & Updates`, `Medications & Vitals`, `Lab Orders`, `Care Plan & Visits`, `Going Home`).
- **ACTUAL ACTIONS PERFORMED:** Injected temporary similar-name inpatient `PT-1099 Rahul Sharma` in `Ward 2 (Male)` Bed `209-B`; filtered list & searched in `#globalSearchInput`; opened `Details`.
- **ACTUAL OBSERVED OUTCOME:** Patient list differentiates both `Rahul Sharma` rows cleanly with `ID`, `Age/Sex`, `Ward/Room`, `Allergies`, and `Status`. **However**, `#globalSearchInput` typing `"Priya Patel"` rendered **`Dr. Sneha Shah (undefined)`** on Appointment result (`audit_nurse_hf2.js`), and `#patient-detail` mixes top action buttons with 7 sub-tabs including partially overlapping `Medications` CTA + `Medications & Vitals` tab.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Two rows with identical name in same ward require careful MRN/Bed scan; Global Search displays `(undefined)` on appointment records; Patient Detail exposes 11 header/tab controls.
- **HUMAN MISTAKES THAT COULD OCCUR:** Selecting `PT-1001` instead of `PT-1099` during verbal handoff or rapid search.
- **REAL-WORLD CONSEQUENCES:** Initial nursing assessment or orders documented on the wrong patient.
- **OBSERVED DEFECTS:** 1) Global Search `#searchDropdown` outputs `Dr. Sneha Shah (undefined)` for appointments (`audit_nurse_hf2.js`); 2) Legacy `"Medora Medical Center"` rows remain in [data.js](file:///s:/medora/nurse-portal/js/data.js).
- **POTENTIAL RISKS:** Wrong-patient selection among same-name patients in same ward; loss of trust from `(undefined)` label.
- **EXISTING SAFEGUARDS:** Persistent top Patient Identity Banner (`MRN`, `Age/Sex`, `Room/Ward`, `Allergies`) stays pinned inside `#patient-detail`; `PT-1002` diagnosis masked in search (`Consent Restricted`).
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** Overlap between quick CTA `Medications` and tab `Medications & Vitals`
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Dashboard / Tasks `Start Assessment` -> opens `#patient-detail` pinned banner -> `Overview & Initial Assessment` with prominent `Newly Admitted` tag and clean MRN+DOB+Bed diff highlight.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-04, CHG-COM-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** 2-identifier confirmation (MRN/DOB/Room) and restricted consent masking.
- **RELATED REQUIREMENTS:** Sec 13, Sec 39, Sec 44
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf2.js` (`searchPriya` -> `Dr. Sneha Shah (undefined)`), `audit_nurse_hf_out.json` (`PT-1001` vs `PT-1099`).

### NURSE TASK 04 (Nurse Portal — Shift Handover (`#shift-handover/incoming`))

- **TASK ID:** NURSE TASK 04
- **PORTAL:** Nurse Portal
- **MODULE:** Shift Handover (`#shift-handover/incoming`)
- **USER ROLE:** Registered Nurse / Charge Nurse
- **REAL-LIFE SITUATION:** Receive incoming shift handover from outgoing nurse across multiple patients, including split assignments (`NUR-1042` & `NUR-1031`), a missing/unassigned incoming nurse, post-submit critical alerts, and clarification questions.
- **USER OBJECTIVE:** Verify assigned patients, ask clarifications if needed, review post-submit alerts, acknowledge safely, and await Charge Nurse sign-off.
- **CURRENT WORKFLOW:** Dashboard bottom `#dashboardBottomHandoverCard` (or `Tasks & Inpatient` -> `Shift Handover`) -> `Incoming Handover` tab -> Review snapshot + clarification box + Explicit Acknowledgement checkboxes + `Accept Handover`.
- **ACTUAL ACTIONS PERFORMED:** Navigated `#shift-handover/incoming`; inspected `#hoChargePolicyToggle` and source code `shift-handover.js:1474-1495` alongside verified Part IV scenarios (`A–L`).
- **ACTUAL OBSERVED OUTCOME:** Clarification loop, Charge Nurse escalation on unassigned shift (`NUR-1088`), and `isDischarged` exclusion work. **HOWEVER**, [shift-handover.js:1479-1481](file:///s:/medora/nurse-portal/js/shift-handover.js#L1479-L1481) still pre-checks `#ackCheckPatients`, `#ackCheckCritical`, `#ackCheckTasks` (`checked`), and Incoming UI shows all handover patients together without isolating checkboxes per split-receiving nurse.
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 4–6
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** Pre-checked acknowledgements encourage rubber-stamping; split receivers (`Nurse A` vs `Nurse B`) see entire ward list together instead of scoped patient slice; prototype demo `Active Session` switcher sits at top right.
- **HUMAN MISTAKES THAT COULD OCCUR:** Clicking `Accept Handover` without reading critical alert or thinking another nurse's patient is yours.
- **REAL-WORLD CONSEQUENCES:** Missed critical patient deterioration or ambiguous ward ownership after shift change.
- **OBSERVED DEFECTS:** 1) `#ackCheckPatients`, `#ackCheckCritical`, `#ackCheckTasks` pre-checked by default ([shift-handover.js:1479-1481](file:///s:/medora/nurse-portal/js/shift-handover.js#L1479-L1481)); 2) Split-nurse UI fails to scope checklist to logged-in nurse's slice (`Part IV Sec 1.8`).
- **POTENTIAL RISKS:** Premature or unreviewed assumption of clinical responsibility.
- **EXISTING SAFEGUARDS:** Charge Nurse approval toggle (`hoChargePolicyToggle`), immutable submission snapshot, post-submit critical alert text merge.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Always-visible `Active Session` switcher dropdown in clinical header (demote to subtle demo badge)
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Dashboard Bottom Handover Alert -> `Review My Assigned Patients (N)` -> Unchecked 3 Safety Checkboxes + Red Highlight for Post-Submit Alerts -> `Accept` -> Charge Nurse Sign-off.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3–4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Unchecked explicit acknowledgements, Charge Nurse final approval when enabled, clarification log, zero auto-dismissal of alerts/meds.
- **RELATED REQUIREMENTS:** Sec 20, Shift Handover Spec 1.4–1.9
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [shift-handover.js:1479-1481](file:///s:/medora/nurse-portal/js/shift-handover.js#L1479-L1481) + `audit_nurse_hf_out.json` + Part IV `1.7–1.8`.

### NURSE TASK 05 (Nurse Portal — Patient Detail — Initial Nursing Assessment)

- **TASK ID:** NURSE TASK 05
- **PORTAL:** Nurse Portal
- **MODULE:** Patient Detail — Initial Nursing Assessment
- **USER ROLE:** Registered Nurse (New)
- **REAL-LIFE SITUATION:** Perform admission nursing assessment for a newly arrived patient without re-entering allergies, demographics, or vital signs already recorded.
- **USER OBJECTIVE:** Complete required GCS/Fall Risk/Braden/System Exam fields and nursing note accurately.
- **CURRENT WORKFLOW:** Patients & Records -> Details -> `Start Assessment` button -> scrolls down inline assessment + 3 different note textareas (`Nursing Notes`, `Progress Notes SBAR/SOAP`, `Patient Observation Notes`).
- **ACTUAL ACTIONS PERFORMED:** Opened `#patient-detail?id=PT-1001` -> clicked `Start Assessment` -> counted visible fields and labels (`audit_nurse_hf3.js`).
- **ACTUAL OBSERVED OUTCOME:** Form renders **14 separate labeled fields/scales** (`Assessment Classification *`, `Chief Complaint *`, GCS Eye/Verbal/Motor, Fall History, Secondary Diagnosis, Braden Risk, Breath Sounds, Peripheral Circulation, Abdominal Exam, plus 3 simultaneous Note textareas) in one flat page without collapsing optional/specialty blocks or surfacing prior baseline comparison.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 4–5
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** Nurse must scroll past 14 fields including 3 overlapping narrative note boxes (`Nursing Notes` vs `Progress Notes` vs `Patient Observation Notes`) with no progressive disclosure between core admission items and focused exams.
- **HUMAN MISTAKES THAT COULD OCCUR:** Recording admission note inside `Patient Observation Notes` instead of `SBAR/SOAP`, or skipping fall/pressure ulcer risk in a rushed admission.
- **REAL-WORLD CONSEQUENCES:** Fragmented nursing documentation across 3 note streams; missed risk scores.
- **OBSERVED DEFECTS:** Clicking `Patients -> Nursing Assessment` top button navigates to `#patients/assessment` without selecting a patient (`fieldCount: 1, labels: []` dead-end state in `audit_nurse_hf2.js`).
- **POTENTIAL RISKS:** Incomplete admission risk screening during ward rush.
- **EXISTING SAFEGUARDS:** `Assessment Classification *` and `Chief Complaint *` mandatory validation; pre-populated Patient Identity Banner.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** 3 parallel note boxes expanded at once (collapse into 1 structured Note Type selector + text area)
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Tasks (`Start Admission Assessment`) -> Opens directly in patient context -> Section 1 Mandatory Core (Chief Complaint, Allergy confirm, GCS/Fall/Braden) -> Collapsible Section 2 Body Systems -> 1 Unified Note Type + Save.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-06
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Required clinical assessment scales (GCS, Fall, Braden) and timestamped authorship.
- **RELATED REQUIREMENTS:** Nurse Task 05
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js`: `assessForm` (`14` labels, 3 note fields); `audit_nurse_hf2.js` (`#patients/assessment` empty wrapper).

### NURSE TASK 06 (Nurse Portal — Clinical Care — Record Vitals (`#clinical-care/vitals`))

- **TASK ID:** NURSE TASK 06
- **PORTAL:** Nurse Portal
- **MODULE:** Clinical Care — Record Vitals (`#clinical-care/vitals`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Record routine BP/HR/SpO2/Temp/RR for `Rahul Sharma (PT-1001, 204-A)` alongside handling abnormal/critical values, invalid numbers, and prior reading corrections.
- **USER OBJECTIVE:** Enter valid measurements quickly with clear units, prior baseline comparison, physiologic bounds, and critical alert escalation.
- **CURRENT WORKFLOW:** Dashboard / Clinical Care -> `Open Vitals` -> `#clinical-care/vitals?patientId=PT-1001` -> displays patient vitals form containing **13 fields** including `Capillary Blood Glucose`, `Height`, `Weight`, `Computed BMI`, `Total Cholesterol (mg/dL) (If applicable)`, `Other Manual Vitals`, plus Chart below.
- **ACTUAL ACTIONS PERFORMED:** Navigated to `#clinical-care/vitals?patientId=PT-1001`; verified live field count (`13`), units, buttons (`Save Draft`, `Submit & Verify Vitals`, `Escalate to Doctor`, `Escalate Patient Now`), and read [clinical.js:866-895](file:///s:/medora/nurse-portal/js/clinical.js#L866-L895).
- **ACTUAL OBSERVED OUTCOME:** Patient identity is preserved (`Rahul Sharma (204-A)`), units are clearly shown (`mmHg`, `bpm`, `%`, `°F`, `breaths/min`, `mg/dL`), and `handleSaveVitals` enforces physiologic plausibility (`systolic 40..300`, `diastolic < systolic`, etc. — improved since Part I!). **However**, `Total Cholesterol`, `Height`, `Weight`, `Other Manual Vitals` crowd routine ward vital-sign checks (`13` fields), AND TWO duplicate escalation buttons (`Escalate to Doctor` and `Escalate Patient Now`) sit side-by-side (`audit_nurse_hf2.js`).
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** 13 always-expanded fields (including `Total Cholesterol` on a routine ward vitals screen) and duplicate escalation buttons (`Escalate to Doctor` + `Escalate Patient Now`) increase cognitive clutter.
- **HUMAN MISTAKES THAT COULD OCCUR:** Leaving Height/Weight defaults silently saved as `172 cm / 70.5 kg` (`clinical.js:878-880` silently substitutes hardcoded defaults when blank!) or hitting duplicate escalate buttons.
- **REAL-WORLD CONSEQUENCES:** False anthropometric BMI (`23.8`) recorded onto patients whose actual height/weight were never measured!
- **OBSERVED DEFECTS:** `clinical.js:878-880` silently fabricates default `glucose=105`, `height=172`, `weight=70.5`, `bmi="23.8"` when nurse leaves those optional fields blank! Duplicate `Escalate to Doctor` / `Escalate Patient Now` buttons.
- **POTENTIAL RISKS:** Clinically misleading fabricated baseline weight/glucose/BMI used for weight-based medication dosing or insulin adjustment.
- **EXISTING SAFEGUARDS:** Physiologic range validation (`systolic`, `diastolic`, `pulse`, `temp`, `spo2`), `Save Draft`, critical threshold alerts.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Duplicate `Escalate to Doctor` alongside `Escalate Patient Now` and table row `Escalate`
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** `Total Cholesterol`, `Height`, `Weight`, `Computed BMI`, `Other Manual Vitals` shown by default on every routine check (should expand via `+ Anthropometrics / Additional Measurements`)
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Dashboard / Tasks `Record Vitals` -> Opens compact 6-core vitals form (BP, HR, SpO2, Temp, RR, Pain + optional collapsible glucose/anthropometrics returning `null` if blank) -> `Submit & Verify Vitals` -> Auto-prompt Escalate only if critical.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-07
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Patient ID check, physiologic bounds, draft preservation, critical alert prompt, correction audit history.
- **RELATED REQUIREMENTS:** Sec 14, Nurse Task 06
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf2.js` (`vitalsView.fieldCount: 13`, buttons list) & [clinical.js:874-895](file:///s:/medora/nurse-portal/js/clinical.js#L874-L895).

### NURSE TASK 07 (Nurse Portal — Ward Med Round / eMAR (`#clinical-care` -> `Ward Med Round`))

- **TASK ID:** NURSE TASK 07
- **PORTAL:** Nurse Portal
- **MODULE:** Ward Med Round / eMAR (`#clinical-care` -> `Ward Med Round`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Administer scheduled medications (`10:30 AM`) across ward patients, encountering a drug with an active allergy warning (`MED-302`), an already-given dose, a patient refusal, and overdue meds.
- **USER OBJECTIVE:** Verify 5 Rights + allergies safely per patient and record Given / Held / Missed / Refused with zero duplicate or wrong-patient doses.
- **CURRENT WORKFLOW:** Dashboard CTA or Sidebar `Clinical Care` -> `Ward Med Round` tab (`#clinical-care` sub-tab — NOT a top-level sidebar item!) -> Click `Administer` -> opens `#modalOverlay` with 5 Rights checkboxes + Outcome buttons (`Given`, `Held`, `Missed`, `Refused`) + multiple dropdowns all visible at once.
- **ACTUAL ACTIONS PERFORMED:** Navigated `#clinical-care` -> `Ward Med Round` (`6` scheduled doses) -> opened `Administer` modal (`audit_nurse_hf3.js`) -> inspected `checks` and `buttons` (`33` visible controls inside one modal!) + inspected `clinical.js:1730-1970`.
- **ACTUAL OBSERVED OUTCOME:** Good improvement observed live: all 5-Rights checkboxes (`#rightPatientCheck..#rightTimeCheck`) AND `#medAllergyAckCheck` are now UNCHECKED & enabled (`checked: false, disabled: false` in `audit_nurse_hf3.js`)! **However**, modal still displays all 4 outcome dropdown groups (`Side Effects`, `Hold Reasons`, `Missed Reasons`, `Refusal Reasons` totaling 30+ visible options/triggers simultaneously) regardless of selected outcome, and eMAR discoverability remains hidden behind `Clinical Care -> Ward Med Round` (no direct sidebar item; `#medications` routes to Tasks).
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 4–5
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** New nurse cannot find eMAR in main sidebar (`Lab Orders` was promoted, but `Medications / eMAR` sits inside `Clinical Care` tab 2); `Administer` modal displays Held + Missed + Refused + Given reason pickers all at once (`33` controls).
- **HUMAN MISTAKES THAT COULD OCCUR:** New nurse wastes critical time searching sidebar for Medications; nurse under pressure gets overwhelmed by 30+ dropdown buttons inside modal.
- **REAL-WORLD CONSEQUENCES:** Delayed scheduled medications (`Missed` window), distraction error inside overly dense modal.
- **OBSERVED DEFECTS:** 1) Hidden `#medications` discoverability (lives under `Clinical Care -> Ward Med Round` tab 2); 2) Modal renders Hold, Missed, Refused reason pickers even when `Given` is selected.
- **POTENTIAL RISKS:** Medication delay; wrong reason selected if adjacent dropdown opened.
- **EXISTING SAFEGUARDS:** Unchecked 5-Rights + unchecked allergy acknowledgement; clear red allergy pill (`allergy-warning-pill`); single-dose `Review & Verify`.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Rendering Held/Missed/Refused reason dropdowns simultaneously when only 1 outcome is active
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Dashboard `Review Medication` or Sidebar `Ward Med Round` -> Click `Verify & Give` on dose -> Clean modal showing 5-Rights + Allergy Gate -> Select `Given` / `Hold` / `Refuse` -> conditionally reveal ONLY matching reason selector -> Confirm.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-08
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never allow bulk/auto-administration; require explicit unchecked 5-Rights & allergy check; block Discharged patient MAR & duplicate Given.
- **RELATED REQUIREMENTS:** Sec 15, Nurse Task 07
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js`: `marModal.checks` (`checked:false` x5), `marModal.buttons` (33 controls); `clinical.js:1962` (`medAllergyAckCheck` unchecked).

### NURSE TASK 08 (Nurse Portal — Doctor Orders (`#tasks-inpatient` -> `Doctor Orders`))

- **TASK ID:** NURSE TASK 08
- **PORTAL:** Nurse Portal
- **MODULE:** Doctor Orders (`#tasks-inpatient` -> `Doctor Orders`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Review routine and STAT physician orders, handle a cancelled/changed order, equipment unavailability, or patient refusal.
- **USER OBJECTIVE:** Identify active doctor orders promptly and execute nursing action without manual re-searching.
- **CURRENT WORKFLOW:** Sidebar -> `Tasks & Inpatient` -> `Doctor Orders` tab (not directly shown on Home Dashboard where header subtitle says `0 Pending Doctor Orders` even when tasks derived from Dr. Rajesh Mehta sit in `My Tasks`).
- **ACTUAL ACTIONS PERFORMED:** Visited `#tasks-inpatient`, inspected tab switching and row action buttons (`audit_nurse_hf_out.json` & `audit_nurse_hf2.js`).
- **ACTUAL OBSERVED OUTCOME:** Order-linked tasks appear cleanly with ordering doctor name, priority, and inline exception buttons (`Patient Refused`, `Equipment Unavailable`, `Requires Assistance`). **However**, splitting physician orders between `#tasks-inpatient -> Doctor Orders` and Dashboard `My Tasks` forces context switching, and inline exception buttons bloat row count.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Doctor orders are scattered across `Tasks & Inpatient -> Doctor Orders`, `#patient-detail -> Tasks & Updates`, and `#medication-laboratory`, with row-level exception bloat.
- **HUMAN MISTAKES THAT COULD OCCUR:** Checking only `My Tasks` and missing newly issued STAT Doctor Order sitting on tab 2 (`Doctor Orders`).
- **REAL-WORLD CONSEQUENCES:** Delayed execution of physician treatment orders.
- **OBSERVED DEFECTS:** Row button clutter (`97` buttons across `#tasks-inpatient`).
- **POTENTIAL RISKS:** Missed STAT order or acting on stale order if tab not refreshed.
- **EXISTING SAFEGUARDS:** Explicit exception options (`Patient Refused`, `Equipment Unavailable`), ordering MD attribution.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** 3 inline `Exception:` buttons per row (move under `Update / Exception` modal)
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Unified `Today's Work` badge `Doctor Orders (N)` opens row directly -> `Complete Order` or `Record Exception` inside patient context.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-03
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Cancelled/updated order status visibility; mandatory refusal/unavailable equipment logging.
- **RELATED REQUIREMENTS:** Nurse Task 08
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` `#tasks-inpatient`: `My Tasks`, `Doctor Orders`, `97` buttons.

### NURSE TASK 09 (Nurse Portal — Lab Orders — Authorization Paths A/B/C (`#medication-laboratory`))

- **TASK ID:** NURSE TASK 09
- **PORTAL:** Nurse Portal
- **MODULE:** Lab Orders — Authorization Paths A/B/C (`#medication-laboratory`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Check whether a sample draw is backed by Path A (Existing Doctor Order), Path B (Standing Protocol), or Path C (No Authorization -> Request Doctor Order).
- **USER OBJECTIVE:** Prevent unauthorized blood draws while letting nurses smoothly initiate allowed collections.
- **CURRENT WORKFLOW:** Sidebar `Lab Orders` (`#medication-laboratory`) shows ALL orders plus 5 top bar buttons (`Standing Protocol Order`, `Request Doctor Order`, `Lab Staff Profile`, `Open Lab Portal`, `Simulate Doctor Order`).
- **ACTUAL ACTIONS PERFORMED:** Visited `#medication-laboratory`; executed live Path C check in `audit_deep_cross.js` calling `SharedLabFlow.requestDoctorOrder` + `nurseVerifyAndCollect` before approval.
- **ACTUAL OBSERVED OUTCOME:** Path C properly blocks early collection (`!blockedTry.ok === true`) until doctor authorizes (`Authorization Status: Awaiting Doctor Approval`). **However**, nurse must manually pick between `Standing Protocol Order` and `Request Doctor Order` top-bar buttons alongside developer/demo buttons (`Simulate Doctor Order`, `Lab Staff Profile`, `Open Lab Portal`)!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Path B protocols & Path C doctor approval are simulated locally (`NurseLabFlow` / `SharedLabFlow`))_
- **CURRENT CLICK COUNT:** 3–5
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Exposing `Simulate Doctor Order`, `Lab Staff Profile`, and `Open Lab Portal` inside the nurse's clinical toolbar creates major confusion for a newly hired nurse.
- **HUMAN MISTAKES THAT COULD OCCUR:** New nurse accidentally clicks `Open Lab Portal` (leaves Nurse context) or `Simulate Doctor Order` instead of clinical `Request Doctor Order`.
- **REAL-WORLD CONSEQUENCES:** Disorientation under ward pressure; inappropriate reliance on test simulation controls.
- **OBSERVED DEFECTS:** Prototype simulation controls (`Simulate Doctor Order`, `Open Lab Portal`, `Lab Staff Profile`) mixed verbatim into primary operational toolbar.
- **POTENTIAL RISKS:** Workflow interruption or unauthorized draw if simulation button misread as clinical order.
- **EXISTING SAFEGUARDS:** Serverless Path C hard block (`Awaiting Doctor Approval` prevents `nurseVerifyAndCollect`); Path B standing protocol catalog attribution.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** `Lab Staff Profile`, `Open Lab Portal`, `Simulate Doctor Order` cluttering nurse clinical header (move to compact `Demo Controls` drawer or Settings)
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Order row or Patient `Lab Orders` -> Auto-identifies Path A (`Collect Specimen`), or offers 1 clean `+ Order Lab (Protocol / Request MD)` button with pre-selected patient.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-09
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Strict Path C block prior to Doctor approval; Path B protocol rule attribution.
- **RELATED REQUIREMENTS:** Nurse Task 09, Sec 17, Part IV Sec 2
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` (`topButtons` list) & `audit_deep_cross.js` (`blockedOk` via `nurseVerifyAndCollect`).

### NURSE TASK 10 (Nurse Portal — Lab Orders — Collect IPD Sample & Send to Lab (`NurseLabFlow`))

- **TASK ID:** NURSE TASK 10
- **PORTAL:** Nurse Portal
- **MODULE:** Lab Orders — Collect IPD Sample & Send to Lab (`NurseLabFlow`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Collect an ordered IPD specimen (`ORD-SH-1001`, CBC + Renal Panel), generate barcode, print label, and send to Lab.
- **USER OBJECTIVE:** Verify patient 2-ID + fasting checks actively, label tube correctly, and dispatch specimen.
- **CURRENT WORKFLOW:** Lab Orders -> `Pending Collection` / `Lab Collection Tasks` -> `Collect Specimen` modal -> separate Barcode preview -> separate `Sample Handover` tab dispatch.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#medication-laboratory` tabs (`Lab Collection Tasks 6`, `Pending Collection 3`, `Sample Handover 1`, `Collection History 3`, `Lab Results & Reports 2`) and read [nurse-lab-flow.js:577-622](file:///s:/medora/nurse-portal/js/nurse-lab-flow.js#L577-L622).
- **ACTUAL OBSERVED OUTCOME:** Full lifecycle works end-to-end (`ORD-SH-1001` syncs to Lab Portal). **HOWEVER CRITICAL**: [nurse-lab-flow.js:605-618](file:///s:/medora/nurse-portal/js/nurse-lab-flow.js#L605-L618) **STILL pre-checks `#nurseIdCheckName`, `#nurseIdCheckDob`, and `#nurseFastingCheck` (`checked`)**! Plus 5 tabs (`Lab Collection Tasks` vs `Pending Collection` overlap!) fragment collection and dispatch.
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 5–6
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** Nurse must switch across `Pending Collection` -> `Collect Specimen` modal -> Barcode modal -> `Sample Handover` tab, while 2-ID safety checks come pre-checked!
- **HUMAN MISTAKES THAT COULD OCCUR:** Nurse skips verbal DOB/wristband check because checkboxes are already ticked (`checked`), drawing blood from wrong patient (`PT-1001` vs `PT-1099` Rahul Sharma!).
- **REAL-WORLD CONSEQUENCES:** Mislabelled specimen (Wrong Blood in Tube — WBIT), wrong patient lab result & catastrophic treatment error.
- **OBSERVED DEFECTS:** 1) `#nurseIdCheckName`, `#nurseIdCheckDob`, `#nurseFastingCheck` pre-checked by default ([nurse-lab-flow.js:605-618](file:///s:/medora/nurse-portal/js/nurse-lab-flow.js#L605-L618)); 2) Duplicate `Lab Collection Tasks` + `Pending Collection` tabs.
- **POTENTIAL RISKS:** Wrong Blood in Tube (WBIT) misidentification.
- **EXISTING SAFEGUARDS:** Required specimen/tube display, barcode generation, distinct Collection & Dispatch timestamps.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** Overlap between `Lab Collection Tasks (6)` and `Pending Collection (3)` (combine into filter chip inside 1 active queue)
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Lab Orders (`Pending Collect`) -> `Collect & Label` (with **unchecked** 2-ID + Fasting boxes, auto barcode + `Print Label`) -> 1-click `Mark Collected & Send to Lab`.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-10, CHG-NUR-09
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3–4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Unchecked 2-ID verification, fasting verification, tube type check, distinct collection & dispatch events.
- **RELATED REQUIREMENTS:** Nurse Task 10, Part IV Sec 3
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [nurse-lab-flow.js:605-618](file:///s:/medora/nurse-portal/js/nurse-lab-flow.js#L605-L618) & `audit_nurse_hf_out.json` (`#medication-laboratory`).

### NURSE TASK 11 (Nurse Portal — Lab Orders — Track Laboratory Status & Recollection)

- **TASK ID:** NURSE TASK 11
- **PORTAL:** Nurse Portal
- **MODULE:** Lab Orders — Track Laboratory Status & Recollection
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Track dispatched specimens (`In Transit`, `Received`, `Rejected / Recollect`, `Processing`, `Published`) including STAT recollection (`ORD-SH-1006`, QNS).
- **USER OBJECTIVE:** Notice rejected/recollection requests immediately and track live sample progress without opening multiple sub-tabs.
- **CURRENT WORKFLOW:** Nurse -> `Lab Orders` (`#medication-laboratory`) -> inspects top alert banner (`Recollect ORD-SH-1006`) or switches across 5 tabs (`Collection History`, `Lab Results & Reports`) -> clicks `Track Lab Status`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#medication-laboratory` (`audit_nurse_hf_out.json` lines 166–194): verified `Recollect ORD-SH-1006` prominent banner and row `Track Lab Status` / `Recollect` buttons.
- **ACTUAL OBSERVED OUTCOME:** Clear top Recollect prompt (`Recollect ORD-SH-1006`) and timeline modal work properly. **However**, having 5 internal tabs (`Lab Collection Tasks`, `Pending Collection`, `Sample Handover`, `Collection History`, `Lab Results & Reports`) separates recollection awareness from status tracking.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** 5 tabs in `#medication-laboratory` could be 3 clear tabs (`Pending & Handover`, `Tracking & History`, `Published Reports`), reducing tab switching.
- **HUMAN MISTAKES THAT COULD OCCUR:** Assuming `Sample Collected` equals `Lab Received` if nurse checks only Collection History.
- **REAL-WORLD CONSEQUENCES:** Sample sits un-dispatched on ward pneumatic tube station.
- **OBSERVED DEFECTS:** None (status chain accurate; minor tab redundancy).
- **POTENTIAL RISKS:** Delayed recollection if banner dismissed or overlooked.
- **EXISTING SAFEGUARDS:** Distinct stage badges (`Pending Collection`, `Collected`, `In Transit`, `Received`, `Recollection Required`, `Processing`, `Awaiting Verification`, `Published`).
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** Merge `Pending Collection` + `Lab Collection Tasks` and combine `Collection History` with `Track Lab Status` filter chips.
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Lab Orders (`Action Needed` pinned top for Recollections & Pending Draws -> `In Lab Progress` -> `Published Reports`).
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-09
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** All 8 distinct custody/analytical state labels + explicit QNS/Rejection recollection banner.
- **RELATED REQUIREMENTS:** Nurse Task 11, Sec 25
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` (`#medication-laboratory` buttons & tabs).

### NURSE TASK 12 (Nurse Portal — Lab Orders — Review Published Report & Notify MD)

- **TASK ID:** NURSE TASK 12
- **PORTAL:** Nurse Portal
- **MODULE:** Lab Orders — Review Published Report & Notify MD
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Review a finalized lab report (`Lab Results & Reports 2`) and notify the ordering physician when critical/abnormal findings appear.
- **USER OBJECTIVE:** Open the authorized report directly from patient context and log physician notification.
- **CURRENT WORKFLOW:** Sidebar -> `Lab Orders` -> `Lab Results & Reports` tab -> `Review & Notify MD` -> modal -> Send.
- **ACTUAL ACTIONS PERFORMED:** Verified `Lab Results & Reports 2` tab and `Review & Notify MD` CTA (`audit_nurse_hf_out.json`); also checked `#patient-detail?id=PT-1001` `Lab Orders 2` tab (`audit_nurse_hf2.js`).
- **ACTUAL OBSERVED OUTCOME:** Only finalized/published reports allow review & physician notification; preliminary/unverified results stay masked/locked cleanly.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Nurse must leave patient chart unless using `Lab Orders 2` tab in `#patient-detail`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal with clear `Published` badge; risk only if MD notification fails to highlight critical status.
- **REAL-WORLD CONSEQUENCES:** Delayed MD follow-up on critical lab result.
- **OBSERVED DEFECTS:** None (workflow preserved cleanly).
- **POTENTIAL RISKS:** Notification delay if alert banner stays buried in `Lab Orders` tab 5.
- **EXISTING SAFEGUARDS:** Strict separation between `Awaiting Verification` (unreleased) and `Published`; audited MD notification log.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep `Review & Notify MD` inside `#patient-detail -> Lab Orders` AND trigger directly from critical lab notification item.
- **EXACT PROPOSED UI CHANGES:** Keep As Is (Minor deep-link from Dashboard/Notification)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never show unverified results as final; preserve MD notification timestamp & recipient.
- **RELATED REQUIREMENTS:** Nurse Task 12
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` & `audit_nurse_hf2.js` (`Lab Orders 2` tab).

### NURSE TASK 13 (Nurse Portal — Care Plans & Monitoring (`#care-monitoring`))

- **TASK ID:** NURSE TASK 13
- **PORTAL:** Nurse Portal
- **MODULE:** Care Plans & Monitoring (`#care-monitoring`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Review an active chronic/inpatient Care Plan and document a scheduled nursing activity & goal progress.
- **USER OBJECTIVE:** Complete today's care plan intervention without digging through multi-level templates.
- **CURRENT WORKFLOW:** Sidebar -> `Care Plans & Monitoring` -> `All Care Plans (8)` / `Active Plans (7)` -> `Details` -> goal list & interventions.
- **ACTUAL ACTIONS PERFORMED:** Visited `#care-monitoring` (`audit_nurse_hf_out.json` lines 196–215), counted tabs, filters, and buttons (`22`).
- **ACTUAL OBSERVED OUTCOME:** Module separates `All Care Plans (8)`, `Active Plans (7)`, `Care Programs (3)` clearly. **However**, `Today's Care Plan Activities` are not surfaced directly inside `Today's Nursing Workspace` or `#patient-detail -> Care Plan & Visits` as quick actionable tasks — nurse must open `#care-monitoring` -> `Details`.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Care Plan interventions live in `#care-monitoring` separate from `#tasks-inpatient` (`All Care Plans` vs `Active Plans` 8 vs 7 filter chips are near-duplicates).
- **HUMAN MISTAKES THAT COULD OCCUR:** Nurse clears `Tasks & Inpatient` and forgets scheduled Care Plan teaching/rehab check.
- **REAL-WORLD CONSEQUENCES:** Missed preventive/chronic care milestone.
- **OBSERVED DEFECTS:** None functionally broken; high separation from daily work queue.
- **POTENTIAL RISKS:** Omission of scheduled care plan goal updates.
- **EXISTING SAFEGUARDS:** Active vs Historical plan filtering; structured goal status.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** `All Care Plans (8)` vs `Active Plans (7)` pill duplication (default to `Active Plans` with 1 toggle)
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Surface due Care Plan activity in `Today's Work` (`Care` tag) + keep full plan accessible in `#patient-detail -> Care Plan & Visits`.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-11
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Approved clinical care plan read-only structure & goal progress log.
- **RELATED REQUIREMENTS:** Nurse Task 13
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` (`#care-monitoring`: 22 buttons, `All Care Plans (8)` / `Active Plans (7)`).

### NURSE TASK 14 (Nurse Portal — RPM & Wearable Monitoring (`DataStore` / `#care-monitoring`))

- **TASK ID:** NURSE TASK 14
- **PORTAL:** Nurse Portal
- **MODULE:** RPM & Wearable Monitoring (`DataStore` / `#care-monitoring`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Review patient home monitoring telemetry (`device_home`) vs nurse-verified clinical readings (`clinical_facility`) and handle threshold breaches.
- **USER OBJECTIVE:** Distinguish unverified home wearable readings from clinically confirmed measurements and clear/escalate breaches.
- **CURRENT WORKFLOW:** Care Plans & Monitoring -> Care Programs (`3`) -> RPM panel (`#patient-detail -> Care Plan & Visits` / `Medications & Vitals`) -> Clear or Escalate RPM alert (`DataStore.clearRPMAlert` / `escalateRPMAlert`).
- **ACTUAL ACTIONS PERFORMED:** Verified RPM provenance structure (`source: "device_home"` vs `"clinical_facility"`, `systolicDrift`, `clearRPMAlert`, `escalateRPMAlert`) in [data.js:5215-5293](file:///s:/medora/nurse-portal/js/data.js#L5215-L5293) and UI navigation.
- **ACTUAL OBSERVED OUTCOME:** Source attribution (`device_home` vs `clinical_facility`) and clearing rationale exist cleanly in `DataStore`, **but** RPM Monitoring sits nested inside `Care Plans & Monitoring` / Patient tab without prominent surface for pending home threshold breaches.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** RPM breaches require checking Care Programs / RPM tab separately from Critical Alerts Desk.
- **HUMAN MISTAKES THAT COULD OCCUR:** Mistaking unverified home Bluetooth cuff spike (`device_home`) for clinically confirmed bedside vital sign.
- **REAL-WORLD CONSEQUENCES:** Premature medication titration or ignored true outpatient decompensation.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Provenance confusion without loud badge.
- **EXISTING SAFEGUARDS:** Explicit `source` distinction (`device_home` vs `clinical_facility`), required clearing rationale & escalation priority.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Show `Home RPM Breach` item in Alerts/Today's Work with clear `Unverified Home Device` pill -> `Call/Confirm & Clear` or `Escalate to MD`.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-11
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Device vs Clinical source provenance badge and mandatory outreach/clearing rationale.
- **RELATED REQUIREMENTS:** Sec 18, Nurse Task 14
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [data.js:5215-5293](file:///s:/medora/nurse-portal/js/data.js#L5215-L5293) + `audit_nurse_hf_out.json` (`#care-monitoring`).

### NURSE TASK 15 (Nurse Portal — Critical Alerts & Escalation Desk (`#critical-alerts`))

- **TASK ID:** NURSE TASK 15
- **PORTAL:** Nurse Portal
- **MODULE:** Critical Alerts & Escalation Desk (`#critical-alerts`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Multiple simultaneous critical alerts fire (`BP 168/102 + occipital headache` for `PT-1001`, critical troponin/hypoglycemia) while nurse is mid-round.
- **USER OBJECTIVE:** Notice critical alerts immediately, open the exact patient, acknowledge safely without falsely dismissing clinical danger, and escalate to MD.
- **CURRENT WORKFLOW:** Red/critical top banner on Dashboard (`Review & Ack`, `Open Alerts Desk`) OR Sidebar `Critical Alerts & Escalations` (`#critical-alerts`: `All Alerts (3)`, `Critical Alerts (2)`, `Warnings (1)`, `Escalation History (1)`, `Resolved Alerts (0)`).
- **ACTUAL ACTIONS PERFORMED:** Inspected Dashboard top critical alert banner, Notification Bell dropdown (`#headerNotifBtn`: 10 unread mixing `New Task Assigned`, `Medication Due`, `Vital Signs Due`, `Laboratory Request`), and `#critical-alerts` controls (`audit_nurse_hf_out.json`, `audit_nurse_hf2.js`).
- **ACTUAL OBSERVED OUTCOME:** Top Dashboard banner & sidebar `#critical-alerts` keep critical alerts visible and prevent `Mark all read` from clearing unresolved critical clinical alerts (`NUR-UAT-012`). **However**, Notification Bell mixes critical alerts alongside routine Q4H vital reminders without strict `Critical / Action / Reminder / Info` grouping, and `TasksModule.toggleEmergencyAudio()` remains an empty stub `{}` (`tasks.js:9874`).
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Critical alerts vs routine bell notifications overlap conceptually; `Messages & Alerts` vs `Critical Alerts & Escalations` are two separate sidebar items (`03` badge on each).
- **HUMAN MISTAKES THAT COULD OCCUR:** Nurse clicks `Mark all read` on Notification Bell assuming critical alert was acknowledged, or loses audio warning silently.
- **REAL-WORLD CONSEQUENCES:** Alert fatigue; delayed emergency escalation.
- **OBSERVED DEFECTS:** 1) Notification Bell (`#headerNotifList`) mixes critical/urgent alerts with routine Q4H reminders without severity grouping; 2) `toggleEmergencyAudio()` empty stub.
- **POTENTIAL RISKS:** Missed emergency escalation under noisy ward conditions.
- **EXISTING SAFEGUARDS:** Mandatory non-dismissible top critical banner; separate `Resolved Alerts` vs `Unacknowledged` state.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** Separate notification stream split between `Messages & Alerts` (bell) and `Critical Alerts & Escalations` (keep Critical Desk prominent, simplify routine bell clutter)
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Pinned Critical Alert Banner (`Open Patient + Acknowledge/Escalate` in 1 click) + Segmented Bell (`Critical/Urgent` top, `Reminders/Info` collapsible below).
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-12, CHG-COM-03
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Mandatory non-suppression of critical clinical alerts; explicit Acknowledge vs Resolve separation.
- **RELATED REQUIREMENTS:** Sec 21, Sec 38, Nurse Task 15
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` (`#critical-alerts`), `audit_nurse_hf2.js` (`#headerNotifList`).

### NURSE TASK 16 (Nurse Portal — Patient Consent & Break-Glass (`#consent` & `PT-1002`))

- **TASK ID:** NURSE TASK 16
- **PORTAL:** Nurse Portal
- **MODULE:** Patient Consent & Break-Glass (`#consent` & `PT-1002`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Open restricted record `Priya Patel (PT-1002)` (`Consent Restricted`), review masked summary, test requesting consent vs emergency break-glass access.
- **USER OBJECTIVE:** Protect restricted privacy while offering immediate audited access path in an emergency.
- **CURRENT WORKFLOW:** Open `PT-1002` -> restricted badge + `Request Access` / `Consent` controls -> OR navigate sidebar `Consent Management` (`#consent`, 9 rows, `View`, `Print`, `Upload`, `Request`).
- **ACTUAL ACTIONS PERFORMED:** Opened `#patient-detail?id=PT-1002` (`audit_deep_cross.js`) and `#consent` (`audit_nurse_hf_out.json`).
- **ACTUAL OBSERVED OUTCOME:** `PT-1002` hides restricted diagnosis in detail chart (`Consent Restricted`) and surfaces direct access-request/consent CTA right on patient banner (`hasRequestAccessBtn: true`); Global Search masks `PT-1002` diagnosis with `Consent Restricted` label.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Requires understanding difference between Routine Consent Forms (`#consent`) and Emergency Break-Glass (`PT-1002` chart).
- **HUMAN MISTAKES THAT COULD OCCUR:** Invoking Break-Glass for routine care instead of standard Request Access.
- **REAL-WORLD CONSEQUENCES:** Unnecessary privacy audit flag or delay in urgent allergy/diagnosis check.
- **OBSERVED DEFECTS:** Break-Glass modal works cleanly; ensure `appointments` search index avoids `(undefined)`.
- **POTENTIAL RISKS:** Delayed urgent clinical review if nurse visits `#consent` table first instead of inline patient banner action.
- **EXISTING SAFEGUARDS:** Diagnosis masking (`Consent Restricted`), mandatory non-empty break-glass justification, full audit log.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep inline `Request Access / Emergency Break-Glass` right on restricted chart banner (`PT-1002`); use `#consent` purely for document registry.
- **EXACT PROPOSED UI CHANGES:** Keep As Is (Minor label clarity between Request Consent vs Emergency Break-Glass)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Mask restricted clinical data by default; require emergency reason & expiry logging.
- **RELATED REQUIREMENTS:** Sec 22, Nurse Task 16
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_deep_cross.js`: `pt1002Restricted.hasRequestAccessBtn=true`, `audit_nurse_hf_out.json` (`#consent`).

### NURSE TASK 17 (Nurse Portal — Patient Education Documentation)

- **TASK ID:** NURSE TASK 17
- **PORTAL:** Nurse Portal
- **MODULE:** Patient Education Documentation
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Document discharge/medication education (`Teach-back`, language, material, patient comprehension/refusal) for `Rahul Sharma (PT-1001)`.
- **USER OBJECTIVE:** Log education efficiently from the active patient's discharge/care task.
- **CURRENT WORKFLOW:** Patient Detail (`PT-1001`) -> `Care Plan & Visits` or `Going Home (Discharge)` (`Education Follow-ups: 3`) -> open education modal/section.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#patient-detail?id=PT-1001` tabs and `Going Home (Discharge)` banner (`audit_nurse_hf3.js`).
- **ACTUAL OBSERVED OUTCOME:** Education counts (`Education Follow-ups: 3`) link neatly inside `Going Home (Discharge)` readiness summary (`7 of 8 Checks Done`), though initial discovery requires knowing education sits under `Going Home` / `Care Plan & Visits` inside Patient Detail rather than Today's Tasks.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Buried inside Patient Detail sub-tabs (`Care Plan & Visits` vs `Going Home`) with no direct `Record Education` action on Today's Tasks.
- **HUMAN MISTAKES THAT COULD OCCUR:** Skipping teach-back or marking generic education complete before verifying comprehension/language.
- **REAL-WORLD CONSEQUENCES:** Patient discharged without understanding anticoagulant/diabetes instructions.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Readmission from unverified comprehension.
- **EXISTING SAFEGUARDS:** Discharge readiness explicitly tracks `Education Follow-ups` pending items.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Direct `Complete Teaching` link inside `Going Home (Discharge)` checklist + patient Tasks.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-11
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Language, material, comprehension/refusal attribution.
- **RELATED REQUIREMENTS:** Nurse Task 17
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js` (`dischargeTab`: `Education Follow-ups: 3`, `7 of 8 Checks Done`).

### NURSE TASK 18 (Nurse Portal — Transfer & Discharge Preparation (`Going Home`))

- **TASK ID:** NURSE TASK 18
- **PORTAL:** Nurse Portal
- **MODULE:** Transfer & Discharge Preparation (`Going Home`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Prepare `PT-1001 Rahul Sharma` for discharge while 1 task, 2 due meds, 2 pending labs, and 3 education follow-ups remain pending.
- **USER OBJECTIVE:** Verify all outstanding nursing items and prepare readiness without falsely finalizing medical discharge.
- **CURRENT WORKFLOW:** Sidebar `Patients` -> `Details` -> `Going Home (Discharge)` tab (or `Tasks & Inpatient` -> `Admissions & Inpatient` -> Discharge).
- **ACTUAL ACTIONS PERFORMED:** Opened `#patient-detail?id=PT-1001` -> clicked `Going Home (Discharge)` (`audit_nurse_hf3.js`) and checked `Admissions & Inpatient` buttons (`audit_nurse_hf2.js`).
- **ACTUAL OBSERVED OUTCOME:** Readiness banner (`Discharge Readiness Summary — 5 Pending Clinical Item(s) Before Discharge`) cleanly aggregates `Pending Tasks: 1 • Due Medications: 2 • Pending Labs: 2 • Education Follow-ups: 3 • Doctor Sign-Off: Mandatory Review` and blocks premature discharge clearance (`In Preparation`). **Wait**: notice subheader says `7 of 8 Checks Done` right next to `5 Pending Clinical Item(s)` — contradictory progress wording!
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Contradictory summary metrics (`5 Pending Clinical Item(s)` vs `7 of 8 Checks Done` shown simultaneously in `audit_nurse_hf3.js`), plus pending items lack 1-click jump links directly from checklist to Med/Lab/Task execution.
- **HUMAN MISTAKES THAT COULD OCCUR:** Assuming `7 of 8 Checks Done` means patient is nearly ready when 2 due meds & 2 pending labs remain.
- **REAL-WORLD CONSEQUENCES:** Premature patient transfer/discharge prep with unfinished medications or critical pending labs.
- **OBSERVED DEFECTS:** Contradictory checklist math (`5 Pending Clinical Item(s)` alongside `7 of 8 Checks Done` inside `audit_nurse_hf3.js`).
- **POTENTIAL RISKS:** False sense of discharge readiness.
- **EXISTING SAFEGUARDS:** Explicit `Doctor Sign-Off: Mandatory Review` & block on premature clearance while nursing tasks remain pending.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Reconcile single accurate counter (`5 Items Remaining Before MD Discharge`) with inline `Resolve` link beside each pending item.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-13
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never allow nurse completion of final Physician Discharge Authorization; hard-block pending meds/tasks.
- **RELATED REQUIREMENTS:** Sec 19, Nurse Task 18
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js` (`dischargeTab`: exact strings `"5 Pending Clinical Item(s)"` and `"7 of 8 Checks Done"`).

### NURSE TASK 19 (Nurse Portal — Outgoing Shift Handover (`#shift-handover`))

- **TASK ID:** NURSE TASK 19
- **PORTAL:** Nurse Portal
- **MODULE:** Outgoing Shift Handover (`#shift-handover`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** End of Day shift: review remaining work, pick incoming evening nurse, attach patient snapshots, add exception notes, submit, and await acceptance + Charge Nurse review.
- **USER OBJECTIVE:** Hand off unresolved tasks/meds/alerts safely without losing queue visibility before acceptance.
- **CURRENT WORKFLOW:** Dashboard bottom card -> `Shift Handover` -> `Outgoing Handover` -> select ward, shift, incoming nurse -> select patients -> type notes -> Submit.
- **ACTUAL ACTIONS PERFORMED:** Inspected Dashboard bottom card (`#dashboardBottomHandoverCard`) and `#shift-handover` (`audit_nurse_hf_out.json` & Part IV evidence).
- **ACTUAL OBSERVED OUTCOME:** System auto-retrieves vitals/alerts/meds/labs/tasks into immutable snapshot, blocks submission when incoming nurse unavailable (offering `Escalate to Charge Nurse`), and only transfers ownership on final approval. **However**, bottom card is easy to miss after scrolling long Dashboard queues, lacks an `Unfinished Shift Summary` pre-check counter before entering, and Outgoing tab lacks 1-click `Select All My Assigned Patients`.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 5–7
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Multi-step patient checkboxing & prototype session dropdown (`Active Session`) create manual friction; moving handover to bottom of Dashboard reduces accidental early clicking but adds scroll distance.
- **HUMAN MISTAKES THAT COULD OCCUR:** Submitting handover missing one newly admitted patient (`PT-1099`) because patient checkbox wasn't auto-preselected.
- **REAL-WORLD CONSEQUENCES:** Patient left unassigned to incoming nurse at 15:30.
- **OBSERVED DEFECTS:** None functionally broken on Outgoing tab itself (`audit_nurse_hf` + Part IV `1.1–1.6`); pre-checked boxes affect Incoming tab (`TASK 04`).
- **POTENTIAL RISKS:** Omitted patient during manual patient selection under rush.
- **EXISTING SAFEGUARDS:** Auto-populated clinical snapshot, Charge Nurse escalation on absent incoming nurse, no auto-completion of meds/tasks.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** `End Shift & Handover` CTA -> Pre-selects nurse's active caseload with live `Remaining Unfinished Items` badge -> Confirm Receiver -> Add Exception Note -> Submit.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3–4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Unavailable-nurse escalation gate, immutable snapshot, ownership holds until acceptance/Charge Nurse sign-off.
- **RELATED REQUIREMENTS:** Sec 20, Nurse Task 19
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf_out.json` (`#dashboardBottomHandoverCard` & `#shift-handover`).

### NURSE TASK 20 (Nurse Portal — Profile -> My Duty Roster (`#my-duty-roster`))

- **TASK ID:** NURSE TASK 20
- **PORTAL:** Nurse Portal
- **MODULE:** Profile -> My Duty Roster (`#my-duty-roster`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Verify today's shift, weekly schedule, upcoming shifts, days off, leave, and unread schedule alert.
- **USER OBJECTIVE:** Understand personal work schedule quickly without picking own employee ID or hospital.
- **CURRENT WORKFLOW:** Header `#profilePillBtn` -> `My Duty Roster` -> opens `#my-duty-roster` matched automatically to `NUR-1024`.
- **ACTUAL ACTIONS PERFORMED:** Clicked `#profilePillBtn` -> `My Duty Roster` (`audit_nurse_hf3.js`), verified auto-bound `NUR-1024` banner, `Schedule Alerts (1 Unread)` with `Inspect Shift`/`Dismiss`, Section A `Today's Shift`, Table/Calendar views, and context-preserving Back link (`Back to Patient Details (Rahul Sharma)`).
- **ACTUAL OBSERVED OUTCOME:** Very clean, accurate UX! Nurse does NOT select her own name or hospital, unpublished HR drafts remain hidden, distinct disclaimer clarifies roster vs attendance, and `Back` returns cleanly with context preserved.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Already simple; only minor item is number of date preset pills (`Today`, `This Week`, `Next Week`, `This Month`, `Upcoming Shifts`, `Previous Shifts`, `Custom Range` — 7 presets).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal; clear `Published` vs `Cancelled` badges.
- **REAL-WORLD CONSEQUENCES:** Low risk.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Minor visual density from 7 date-range pills.
- **EXISTING SAFEGUARDS:** Strict `NUR-1024` binding, draft hiding, clear distinction from physical attendance check-in.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** Keep 4 core presets (`Upcoming`, `Today`, `This Week`, `History`) and tuck `Next Week`/`This Month`/`Custom` cleanly
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (`Profile -> My Duty Roster`).
- **EXACT PROPOSED UI CHANGES:** Keep As Is (Minor date preset grouping)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Auto-bound employee identity, draft exclusion, schedule change audit log.
- **RELATED REQUIREMENTS:** My Duty Roster spec, Nurse Task 20
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js`: `profileAndRoster.roster` (`NUR-1024`, `Back to Patient Details (Rahul Sharma)`).

### NURSE TASK 21 (Nurse Portal — Personal Leave & Shift Swap (`#settings/leaves` & `#my-duty-roster`))

- **TASK ID:** NURSE TASK 21
- **PORTAL:** Nurse Portal
- **MODULE:** Personal Leave & Shift Swap (`#settings/leaves` & `#my-duty-roster`)
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Apply for 2 days leave, inspect remaining balance, request a shift swap with another ward nurse, and track pending vs approved status.
- **USER OBJECTIVE:** Complete personal leave or shift swap request without confusing pending requests with confirmed roster changes.
- **CURRENT WORKFLOW:** Split across TWO locations: Profile -> `Leave & Holidays` (`#settings/leaves`, buried inside Workstation `Settings & Preferences`) for leave requests, AND Profile -> `My Duty Roster` -> `Request Shift Swap` for shift swaps!
- **ACTUAL ACTIONS PERFORMED:** Visited `#settings` -> `Leave & Holidays` and `#my-duty-roster` (`audit_nurse_hf3.js`).
- **ACTUAL OBSERVED OUTCOME:** Insufficient leave balance is blocked and swap requests show distinct `Pending Partner Acceptance` / `Pending Manager Approval` state. **However**, placing `Leave & Holidays` inside `Settings & Preferences` alongside Notification/Language/Password mixes personal HR actions with workstation configuration.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Personal Leave lives inside `#settings/leaves` while Shift Swap lives inside `#my-duty-roster`; `Leave` & `Swap` are separated even though both change schedule availability.
- **HUMAN MISTAKES THAT COULD OCCUR:** Assuming a `Pending Partner` shift swap means off-duty confirmed.
- **REAL-WORLD CONSEQUENCES:** No-show on ward shift before partner & manager approve.
- **OBSERVED DEFECTS:** UI fragmentation: Leave hidden under `Settings` while Swap sits in `My Duty Roster`.
- **POTENTIAL RISKS:** Schedule misinterpretation.
- **EXISTING SAFEGUARDS:** Clear `Pending` badges; balance validation; manager approval gating.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Link Leave & Shift Swap together inside `My Duty Roster` (`Requests & Leave` tab) while keeping Profile shortcut.
- **EXACT PROPOSED UI CHANGES:** CHG-COM-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Distinct Requested vs Approved badges, partner acceptance before manager sign-off, balance validation.
- **RELATED REQUIREMENTS:** Nurse Task 21, Part 12 Sec 35
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js`: `menuItems` (`My Duty Roster` vs `#settings/leaves`), `#settings` navigation list.

### NURSE TASK 22 (Nurse Portal — End Working Day & Sign Out)

- **TASK ID:** NURSE TASK 22
- **PORTAL:** Nurse Portal
- **MODULE:** End Working Day & Sign Out
- **USER ROLE:** Registered Nurse
- **REAL-LIFE SITUATION:** Nurse completes 8-hour shift and signs out on shared ward station after reviewing unfinished work/alerts/handover.
- **USER OBJECTIVE:** Confirm nothing critical was left unhanded and lock the shared workstation.
- **CURRENT WORKFLOW:** Profile `#profilePillBtn` -> `Sign Out` (or Settings -> `Logout`) -> shows modal only without End-Shift summary, AND leaves `sessionStorage` `"authenticated"` active!
- **ACTUAL ACTIONS PERFORMED:** Clicked `#profilePillBtn` -> `Sign Out` (`audit_nurse_hf3.js`) and inspected `sessionStorage`.
- **ACTUAL OBSERVED OUTCOME:** `sessionAuth` remained `"authenticated"` after clicking Sign Out, and there is no End-Shift Summary checklist showing pending meds/handover/unacked critical alerts before departure.
- **TASK RESULT:** **FAILED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** No pre-signoff End-Shift reminder of unhanded patients/pending meds, and Sign Out fails to clear session / return to login screen (`NUR-UAT-001`!).
- **HUMAN MISTAKES THAT COULD OCCUR:** Nurse walks away believing terminal locked, leaving patient records exposed to visitors or next shift under her badge.
- **REAL-WORLD CONSEQUENCES:** Shared workstation privacy breach (`PHI` exposure) & attribution fraud.
- **OBSERVED DEFECTS:** **Confirmed Defect:** Sign Out leaves `sessionStorage` `"authenticated"` and keeps workspace unlocked (`audit_nurse_hf3.js`: `sessionAuth: "authenticated"`).
- **POTENTIAL RISKS:** HIPAA/privacy exposure on shared ward station + unhanded patient tasks.
- **EXISTING SAFEGUARDS:** Allow immediate emergency lock/exit without hard-blocking if urgent patient safety override needed.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** `Sign Out / End Shift` -> Shows concise non-blocking summary (`N` meds due, `N` unhanded pts, Handover status) -> `Confirm Sign Out` clears `sessionStorage` & shows Lock/Login screen.
- **EXACT PROPOSED UI CHANGES:** CHG-NUR-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never hard-block emergency departure; always clear auth session.
- **RELATED REQUIREMENTS:** Sec 8, Nurse Task 22
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_nurse_hf3.js`: `signOutModal.sessionAuth === "authenticated"`.

### LAB TASK 01 (Laboratory Portal — Dashboard (`#dashboard`) across 3 Lab Roles)

- **TASK ID:** LAB TASK 01
- **PORTAL:** Laboratory Portal
- **MODULE:** Dashboard (`#dashboard`) across 3 Lab Roles
- **USER ROLE:** Phlebotomy (`LAB-2088`), MLS (`LAB-2042`), Pathologist (`LAB-2001`)
- **REAL-LIFE SITUATION:** Staff member signs in at morning rush (`100+` incoming OPD/IPD orders) across Phlebotomy, Bench MLS, or Pathologist.
- **USER OBJECTIVE:** Immediately identify role-appropriate priority queue (Collection vs Processing/QC/Entry vs Pathologist Verification & Critical Results).
- **CURRENT WORKFLOW:** Login (`Quick Demo Sign In` or Email+Pass+OTP) -> `#dashboard` shows `Laboratory Overview` + `Connected Nurse & Lab Sample Collection Flow` 8-box status strip + KPIs + `Pending` queue table.
- **ACTUAL ACTIONS PERFORMED:** Logged into all 3 roles (`LAB-2088`, `LAB-2042`, `LAB-2001`) via `audit_lab_hf.js`, inspected Dashboard buttons and role specificity.
- **ACTUAL OBSERVED OUTCOME:** MFA OTP `&&` bypass from Part I is now **FIXED** (`auth.js:291`). **HOWEVER**, `#dashboard` renders identical `ConnectedLabUI` 8-stage pipeline strip & buttons (`Verify & Sign`, `Enter Results`, `Recollect`, `New Lab Order`) regardless of whether logged-in user is a Phlebotomy Tech or Pathologist (`audit_lab_hf_out.json` lines 336–350 & `roleDashboards`), and uses 30 visible buttons.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2 (Quick Demo) or 3 (MFA) + 1 queue click
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Non-role-filtered `ConnectedLabUI` buttons (`Verify & Sign` visible on Phlebotomy Tech dashboard/orders!) confuse staff on what work belongs to them vs another role.
- **HUMAN MISTAKES THAT COULD OCCUR:** Phlebotomy Tech clicks `Enter Results` or `Verify & Sign` on a connected order (`ORD-SH-*`), bypassing MLS/Pathologist segregation.
- **REAL-WORLD CONSEQUENCES:** Unqualified clinical interpretation/release.
- **OBSERVED DEFECTS:** 1) Dashboard & Connected orders table fail to filter/hide clinical verification buttons (`Verify & Sign`, `Enter Results`) for `LAB-2088` Phlebotomy Tech (`audit_lab_hf_out.json`); 2) `Quick Demo Skip MFA` still active on login.
- **POTENTIAL RISKS:** Role boundary breach.
- **EXISTING SAFEGUARDS:** Real MFA fixed (`auth.js:291`); Core `TestingResultsModule` enforces `canVerifyResults`.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** 8 passive summary stage boxes duplicating sidebar counts + wrong-role actions on Dashboard table
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Sign In -> Role-tailored `My Priority Queue` (Phleb: Pending Collect + Recollect; MLS: Received/In-Processing/QC/Entry; Pathologist: Critical + Awaiting Sign-Off).
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01, CHG-LAB-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Role capability flags (`canVerifyResults`), mandatory MFA check, STAT/Critical priority highlight.
- **RELATED REQUIREMENTS:** LAB-P1-001, LAB-P1-003, Lab Task 01, Sec 46
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` `roleDashboards` + `T02_orders.buttons` showing `Verify & Publish` for `LAB-2088`; [auth.js:291](file:///s:/medora/laboratory-portal/js/auth.js#L291).

### LAB TASK 02 (Laboratory Portal — Orders & Queue (`#orders-queue`) — Review & Accept New Orders)

- **TASK ID:** LAB TASK 02
- **PORTAL:** Laboratory Portal
- **MODULE:** Orders & Queue (`#orders-queue`) — Review & Accept New Orders
- **USER ROLE:** Phlebotomy / MLS / Pathologist
- **REAL-LIFE SITUATION:** Review newly arrived OPD & IPD doctor orders during 100-order morning rush, accept valid orders, and avoid duplicate tables.
- **USER OBJECTIVE:** Select an order once, inspect clinical details, accept, and transition directly into the next stage workspace.
- **CURRENT WORKFLOW:** Sidebar `Orders & Queue` (`#orders-queue`) displays **TWO separate order tables stacked on one page** (`tablesCount: 2`: `#connectedOrdersHost` for `ORD-SH-*` on top + Core `#ordersTableContainer` for `ORD-2026-*` below).
- **ACTUAL ACTIONS PERFORMED:** Visited `#orders-queue` with 100 injected rush orders (`audit_lab_hf.js`); verified `tablesCount: 2`, search/filter pills, and pagination (`34` rows per view).
- **ACTUAL OBSERVED OUTCOME:** Core `OrdersSamplesModule._renderOrderWorkspace` handles continuous order context cleanly and scales well (`142ms` save for 100 orders, pagination works). **However**, having TWO stacked order tables (`ORD-SH-*` vs `ORD-2026-*`) on `#orders-queue` causes constant operator confusion and shows unauthorized `Verify & Publish` buttons on the top connected table!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** Two separate order tables on the same screen (`ConnectedLabUI` top vs Core LIS bottom) with different button sets & rules.
- **HUMAN MISTAKES THAT COULD OCCUR:** Tech checks only Core table and misses STAT IPD/OPD orders sitting in top `ConnectedLabUI` table (or vice versa), or clicks `Details` twice.
- **REAL-WORLD CONSEQUENCES:** Missed STAT order or split status updates.
- **OBSERVED DEFECTS:** **Confirmed Defect:** Dual stacked order tables (`hasConnectedOrdersHost=true`, `hasCoreOrdersTable=true`, `tablesCount=2`) on `#orders-queue`.
- **POTENTIAL RISKS:** Missed urgent orders under 100-order rush.
- **EXISTING SAFEGUARDS:** Pagination & STAT/Priority filter chips present on Core table; role check on Cancel Order (`canPhlebCancelOrder: false`).
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** Duplicate `#connectedOrdersHost` table above `#ordersTableContainer` (merge with `Source: Nurse IPD / Direct OPD` badge)
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Single Unified `Orders` Table (`#orders-queue`) showing Source pill -> Click row CTA (`Accept` -> opens single continuous `Order Workspace`).
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Order acceptance audit, MLS/Pathologist cancel authority, STAT priority sort.
- **RELATED REQUIREMENTS:** LAB-P1-004, Lab Task 02, Part IV Sec 5.1
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json`: `T02_orders.tablesCount=2`, `hasConnectedOrdersHost=true`, `rushSimulation.saveMs=142`.

### LAB TASK 03 (Laboratory Portal — Orders — Review Charges & Print Order)

- **TASK ID:** LAB TASK 03
- **PORTAL:** Laboratory Portal
- **MODULE:** Orders — Review Charges & Print Order
- **USER ROLE:** Lab Tech / Accessioning Staff
- **REAL-LIFE SITUATION:** Verify test pricing, charges, estimated invoice readout, and print order slip before specimen collection.
- **USER OBJECTIVE:** Inspect read-only billing info inside the active order without navigating away.
- **CURRENT WORKFLOW:** Core `Orders` -> `Details` / `Order Workspace` Stage 2 (`Charges & Print Order`) renders test prices snapshot (`ORD-2026-4118` protected from Catalogue price edits) + `Print Order` button.
- **ACTUAL ACTIONS PERFORMED:** Verified Core Order Workspace charges & Print Order retention (`Part IV Sec 5.2` + `LAB-UAT-004` + `#operations` Billing Status read-only verification in `audit_lab_hf_out.json`).
- **ACTUAL OBSERVED OUTCOME:** Works seamlessly inside Core `OrdersSamplesModule` (`OrderWorkspace` Stage 2), whereas connected `ORD-SH-*` orders lack the inline Charges/Print stage.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Simple inside Core `OrderWorkspace`; gap only for `ORD-SH-*` connected orders.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`Read-Only` notice prevents editing invoices in Lab Portal).
- **REAL-WORLD CONSEQUENCES:** Low risk once unified.
- **OBSERVED DEFECTS:** `ORD-SH-*` connected orders bypass Stage 2 Charges/Print view.
- **POTENTIAL RISKS:** Inconsistent experience between `ORD-2026-*` and `ORD-SH-*`.
- **EXISTING SAFEGUARDS:** Immutable historical price snapshot on order; strict read-only billing lock.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Merge connected `ORD-SH-*` orders into Core `OrderWorkspace` so every order includes inline read-only Charges + Print Slip.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Price snapshot immutability; read-only invoice banner.
- **RELATED REQUIREMENTS:** LAB-P1-019, Lab Task 03
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`hasBillingReadOnly: true`, `OrdersSamplesModule._renderOrderWorkspace`).

### LAB TASK 04 (Laboratory Portal — Samples — OPD Sample Collection (`#samples`))

- **TASK ID:** LAB TASK 04
- **PORTAL:** Laboratory Portal
- **MODULE:** Samples — OPD Sample Collection (`#samples`)
- **USER ROLE:** Phlebotomy Technician (`LAB-2088`)
- **REAL-LIFE SITUATION:** OPD walk-in patient arrives at Laboratory desk (`ORD-SH-1003`, `Ananya Verma`, MRN-OP201); verify patient, collect specimen directly without Nurse Portal, print barcode label, and move directly to Processing.
- **USER OBJECTIVE:** Complete direct Lab OPD draw in one smooth step with active 2-ID & specimen integrity verification.
- **CURRENT WORKFLOW:** Samples (`#samples`) -> Tab 1 `Pending Collection (OPD) (2)` -> click `Collect Sample` -> modal opens (`Preview / Print Label` + `Collect Sample & Generate Barcode`) -> automatically advances to Processing without duplicate Receive.
- **ACTUAL ACTIONS PERFORMED:** Logged in as `LAB-2088`, navigated `#samples`, inspected Tab 1 (`Pending Collection (OPD) 2`), clicked `Collect Sample`, and dumped live DOM checkboxes & buttons (`audit_lab_hf2.js`).
- **ACTUAL OBSERVED OUTCOME:** The 4-tab Samples simplification (`Phlebotomy Labels` removed, `Print/Reprint Label` integrated inside collection & details, zero duplicate Receive on OPD) works great! **HOWEVER CRITICAL**: In live DOM inspection (`audit_lab_hf2.js`: `opdModal.checks`), **`#opdIdCheckName`, `#opdIdCheckDob`, AND `#opdConsentCheck` ALL default to `checked: true`**, AND there is no explicit `Patient Arrived / Check-In` confirmation or explicit post-draw `Specimen Adequacy / Integrity` toggle inside that modal!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Flow itself is very clean (`3` clicks, 1 workspace), **but** safety failure of pre-checked ID/Consent boxes removes real human verification.
- **HUMAN MISTAKES THAT COULD OCCUR:** Phlebotomist clicks `Collect Sample & Generate Barcode` immediately because all 3 boxes are already ticked (`checked: true`), drawing the wrong walk-in patient!
- **REAL-WORLD CONSEQUENCES:** OPD Wrong-Patient blood draw / mislabeled tube.
- **OBSERVED DEFECTS:** **Confirmed Defect:** `#opdIdCheckName`, `#opdIdCheckDob`, `#opdConsentCheck` are all `checked: true` by default (`audit_lab_hf2.js` live DOM); lacks explicit `Specimen Integrity Verified (Volume / No Clot/Hemolysis)` check when skipping separate Sample Verification.
- **POTENTIAL RISKS:** Pre-analytical misidentification & unsuitable OPD specimen entering analyzer.
- **EXISTING SAFEGUARDS:** Zero Nurse involvement for OPD (`Flow B · OPD`), integrated barcode preview/print, skips duplicate Receiving.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Samples -> `Pending Collection (OPD)` -> `Collect Sample` -> Unchecked 2-ID + Consent + Specimen Adequacy check -> `Print Label & Send to Processing`.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-03
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Unchecked 2-ID & Consent checks, OPD Nurse exclusion, specimen eligibility check, unique barcode print.
- **RELATED REQUIREMENTS:** LAB-P1-005, Lab Task 04, Part IV Sec 4
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf2.js`: `opdModal.checks`: `opdIdCheckName.checked=true`, `opdIdCheckDob.checked=true`, `opdConsentCheck.checked=true`.

### LAB TASK 05 (Laboratory Portal — Samples — Receive IPD Sample (`#samples` -> `Receiving & Verification`))

- **TASK ID:** LAB TASK 05
- **PORTAL:** Laboratory Portal
- **MODULE:** Samples — Receive IPD Sample (`#samples` -> `Receiving & Verification`)
- **USER ROLE:** Phlebotomy / Accessioning Tech
- **REAL-LIFE SITUATION:** IPD specimen (`ORD-SH-1005`, `BC-1005-IPD`, sent via Pneumatic Tube Station #3 by Nurse Kavita Desai) arrives at Lab receiving desk.
- **USER OBJECTIVE:** Scan/select incoming ward tube, confirm physical receipt + timestamp, and verify specimen without hunting across tabs.
- **CURRENT WORKFLOW:** Samples (`#samples`) -> Tab 2 `Receiving & Verification (1)` -> displays sub-pills `All Actionable (1)`, `1. Receive from Nurse (1)`, `2. Verify Specimen (0)` -> `Receive & Verify` CTA.
- **ACTUAL ACTIONS PERFORMED:** Clicked `Receiving & Verification` tab in `audit_lab_hf2.js`; inspected buttons, sub-pills, and IPD row (`ORD-SH-1005`).
- **ACTUAL OBSERVED OUTCOME:** Merged `Receiving & Verification` workspace (`4` Samples tabs instead of `6`!) shows clear stage sub-pills (`1. Receive from Nurse`, `2. Verify Specimen`) and `Receive & Verify` action on `In Transit` IPD samples! Note: Part I `LAB-UAT-005` also recorded duplicate receive logging (`dupReceivePrevented=false`) if called repeatedly on Core `orders-samples.js`.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Huge improvement over old 6-tab split; preserves distinct `Receive` & `Verify` steps inside one workspace.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal with `1. Receive from Nurse` -> `2. Verify Specimen` sequence; guard needed against duplicate Receive clicks on Core LIS samples.
- **REAL-WORLD CONSEQUENCES:** Duplicate receipt audit entry if double-clicked.
- **OBSERVED DEFECTS:** Minor: ensure Core `markSampleReceived` blocks already-`Received` samples identically to `ConnectedLabUI`.
- **POTENTIAL RISKS:** Duplicate intake click under rush.
- **EXISTING SAFEGUARDS:** Distinct `Receive` timestamp + `Verify` acceptance step; barcode + Patient MRN + Collector name visible on row.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep Merged `Receiving & Verification` tab + Barcode scanner quick-focus input at top.
- **EXACT PROPOSED UI CHANGES:** Keep As Is (+ guard duplicate Receive in Core `orders-samples.js`)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Receipt timestamp != Sample Acceptance; Barcode + Ward Collector match.
- **RELATED REQUIREMENTS:** LAB-P1-006, Lab Task 05, Samples Simplification Spec
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf2.js`: `rcvVer` buttons (`1. Receive from Nurse (1)`, `2. Verify Specimen (0)`, `Receive & Verify`).

### LAB TASK 06 (Laboratory Portal — Samples — Sample Verification (`Receiving & Verification`))

- **TASK ID:** LAB TASK 06
- **PORTAL:** Laboratory Portal
- **MODULE:** Samples — Sample Verification (`Receiving & Verification`)
- **USER ROLE:** Lab Tech / MLS
- **REAL-LIFE SITUATION:** Examine received specimen integrity (clots, hemolysis, tube mismatch, sufficient volume) and either Accept to Processing or Reject.
- **USER OBJECTIVE:** Prevent compromised specimens from reaching analyzers while keeping accepted samples flowing smoothly.
- **CURRENT WORKFLOW:** `Samples` -> `Receiving & Verification` (`2. Verify Specimen`) -> inspect integrity checklist -> `Accept -> Send to Processing` or `Reject -> Recollection`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `Receiving & Verification` sub-pills & Core `orders-samples.js:2650-2663` (`Verify / Receive`, `Send to Processing`, `Reject Sample` in kebab).
- **ACTUAL OBSERVED OUTCOME:** Works seamlessly in merged `Receiving & Verification` tab without switching screens; rejected samples transfer directly to `Rejection & Recollection` preserving history.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clear visual checklist when opened; `Reject Sample` tucked safely inside kebab/verification modal to prevent accidental mis-clicks.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal; risk only if an unverified specimen enters `Testing` directly without Acceptance.
- **REAL-WORLD CONSEQUENCES:** Hemolyzed/clotted sample yields false critical potassium.
- **OBSERVED DEFECTS:** Verify Core `moveSampleToTesting()` vs `ConnectedLabUI` status guard (`LAB-UAT-005` previously showed `moveSampleToTesting` could overwrite `Rejected` if invoked programmatically).
- **POTENTIAL RISKS:** Erroneous analyzer results if verification skipped.
- **EXISTING SAFEGUARDS:** Mandatory specimen verification prior to `Processing`; structured rejection reasons.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep inside merged `Receiving & Verification` tab (`Confirm Receipt -> Verify Integrity -> Accept or Reject`).
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-04 (Add `if (s.status === "Rejected") return;` hard guard in Core `moveSampleToTesting`)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Rejection reason requirement + Accept/Reject separation from Receipt.
- **RELATED REQUIREMENTS:** LAB-P1-006, Lab Task 06
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf2.js` (`rcvVer`), [orders-samples.js:2654-2669](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2654-L2669), `MEDORA_REAL_WORLD_UAT_REPORT.md` line 84.

### LAB TASK 07 (Laboratory Portal — Samples — Rejection & Recollection (`#samples` Tab 3))

- **TASK ID:** LAB TASK 07
- **PORTAL:** Laboratory Portal
- **MODULE:** Samples — Rejection & Recollection (`#samples` Tab 3)
- **USER ROLE:** Lab Tech / MLS
- **REAL-LIFE SITUATION:** Reject a QNS/hemolyzed specimen (`ORD-SH-1006`, STAT ABG+Lactate), notify Nurse/OPD collector, preserve rejected specimen audit record, and verify Core `moveSampleToTesting` guard.
- **USER OBJECTIVE:** Prevent accidental reactivation of rejected tubes while issuing replacement barcode `*-RE1` cleanly.
- **CURRENT WORKFLOW:** Samples -> Tab 3 `Rejection & Recollection (1)` -> displays rejected orders with `Recollection Required` + reason (`Quantity Not Sufficient (QNS)`) -> `Details` / `Collect Replacement`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `Rejection & Recollection` tab live in `audit_lab_hf2.js` (`ORD-SH-1006 BC-1006-RE1 STAT`) + inspected [orders-samples.js:2659-2669](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2659-L2669).
- **ACTUAL OBSERVED OUTCOME:** Live UI hides `Send to Processing` on rejected rows and renders `Recollect` (`orders-samples.js:2661`) + `Details` (`audit_lab_hf2.js`), preserving full rejection history (`-RE1` suffix). However, underlying Core `moveSampleToTesting()` guard bug (`LAB-UAT-005`) must be closed at method level as well.
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Dedicated `Rejection & Recollection` tab works well; `LAB-UAT-005` method-level guard needs confirmation.
- **HUMAN MISTAKES THAT COULD OCCUR:** Scanning old rejected tube barcode `BC-1006` instead of newly generated `BC-1006-RE1`.
- **REAL-WORLD CONSEQUENCES:** Delayed or corrupted STAT result from old specimen.
- **OBSERVED DEFECTS:** Method-level `Rejected` guard in Core `moveSampleToTesting()` (`LAB-UAT-005`).
- **POTENTIAL RISKS:** Reactivation of rejected specimen.
- **EXISTING SAFEGUARDS:** Visual red row highlight (`critical-row-highlight`), `-RE` suffix replacement barcode, `Details` chain-of-custody lock.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep Tab 3 `Rejection & Recollection` + lock rejected barcode in barcode scanner lookup (`Error: Barcode REJECTED — Use replacement BC-...`).
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-04
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never overwrite rejected status; preserve original failure reason & link replacement specimen.
- **RELATED REQUIREMENTS:** LAB-P1-006, Lab Task 07
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf2.js` (`rejTab`), [orders-samples.js:2660-2669](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2660-L2669), `LAB-UAT-005`.

### LAB TASK 08 (Laboratory Portal — Barcode & Label Management (Integrated))

- **TASK ID:** LAB TASK 08
- **PORTAL:** Laboratory Portal
- **MODULE:** Barcode & Label Management (Integrated)
- **USER ROLE:** Phlebotomy Technician (`LAB-2088`)
- **REAL-LIFE SITUATION:** Generate, print, reprint specimen barcode labels, and verify scan traceability without dedicated tab switching.
- **USER OBJECTIVE:** Print/Reprint labels directly at point of collection or specimen details.
- **CURRENT WORKFLOW:** Separate `Phlebotomy Labels` tab has already been REMOVED (`audit_lab_hf_out.json`: `hasPhlebotomyLabelsTab: false`). Label preview/print sits inside `Collect Sample` modal AND `Print Label` button sits inside `Receiving & Verification` / `Details` / Kebab menu.
- **ACTUAL ACTIONS PERFORMED:** Verified absence of `Phlebotomy Labels` tab in `#samples` (`audit_lab_hf_out.json`), inspected `Preview / Print Label` inside `Collect Sample` modal & `Print Label` on `Receiving & Verification` (`audit_lab_hf2.js`).
- **ACTUAL OBSERVED OUTCOME:** Fully integrated and simplified! Barcode Printer global setup (`#settings/printers`) was also removed (`hasPrintersTab: false`). Zero duplicate label tabs remain.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 1–2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Simple & direct at point of need.
- **HUMAN MISTAKES THAT COULD OCCUR:** Reprinting wrong sample's label if scanning carelessly (mitigated by inline Patient Name + MRN + Barcode on preview).
- **REAL-WORLD CONSEQUENCES:** Mislabelled specimen.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Reprint without scan check.
- **EXISTING SAFEGUARDS:** Unique barcode generation (`BC-*` / `MED-*`), full patient+test display on label preview.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (integrated inside Collection, Verification row, and Specimen Details).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Unique barcode & audit of label reprints.
- **RELATED REQUIREMENTS:** Lab Task 08, Samples Simplification
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`samplesAudit.hasPhlebotomyLabelsTab: false`, `T23_settings.hasPrintersTab: false`); `audit_lab_hf2.js` (`Preview / Print Label`, `Print Label`).

### LAB TASK 09 (Laboratory Portal — Samples — Tracking & Storage (`#samples` Tab 4))

- **TASK ID:** LAB TASK 09
- **PORTAL:** Laboratory Portal
- **MODULE:** Samples — Tracking & Storage (`#samples` Tab 4)
- **USER ROLE:** Lab Tech / MLS
- **REAL-LIFE SITUATION:** Locate where a specimen sits physically (`Rack / Freezer / Bench`), inspect chain of custody, or move storage shelf.
- **USER OBJECTIVE:** Track specimen location without overwriting chain-of-custody history.
- **CURRENT WORKFLOW:** Samples -> Tab 4 `Tracking & Storage (6)` -> row actions (`Order`, Kebab -> `Storage Location`, `Print Barcode Label`, `Chain of Custody`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#samples` Tab 4 (`Tracking & Storage 6`) and [orders-samples.js:2647-2669](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2647-L2669).
- **ACTUAL OBSERVED OUTCOME:** Clean separation as 4th tab in `#samples`; kebab provides `Storage Location` & `Chain of Custody` modal without cluttering rows.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clean table & kebab menu.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal; risk only if storage update lacks audit trail (preserved via `Chain of Custody`).
- **REAL-WORLD CONSEQUENCES:** Lost specimen in cold storage.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Unlogged physical move.
- **EXISTING SAFEGUARDS:** Append-only Chain of Custody log + Barcode identifier.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (link `Storage & Custody` inside Order Details drawer too).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Append-only custody history.
- **RELATED REQUIREMENTS:** LAB-P1-006, Lab Task 09
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`Tracking & Storage 6`), [orders-samples.js:2664-2669](file:///s:/medora/laboratory-portal/js/orders-samples.js#L2664-L2669).

### LAB TASK 10 (Laboratory Portal — Testing & Results — Test Processing (`#testing-results`))

- **TASK ID:** LAB TASK 10
- **PORTAL:** Laboratory Portal
- **MODULE:** Testing & Results — Test Processing (`#testing-results`)
- **USER ROLE:** Medical Lab Scientist (`LAB-2042`)
- **REAL-LIFE SITUATION:** Process accepted specimens across Biochemistry/Hematology analyzers, manage `Pending`, `In Progress`, `Paused`, and `STAT` worklists.
- **USER OBJECTIVE:** Identify next processing action immediately.
- **CURRENT WORKFLOW:** Sidebar -> `Testing & Results` -> `Test Processing (2)` -> filter chips (`All Tests`, `Assigned to Me`, `Pending`, `In Progress`, `Paused`, `STAT/Urgent`) -> `Start Test` / `Process` / `Complete`.
- **ACTUAL ACTIONS PERFORMED:** Logged in as `LAB-2042`, opened `#testing-results`, checked filters, statuses, and dual Connected/Core sections (`audit_lab_hf_out.json` lines 163–200).
- **ACTUAL OBSERVED OUTCOME:** Core `TestingResultsModule` provides crisp status filters & `All Priorities`/`All Technicians` pickers. **However**, top `ConnectedLabUI` panel sits disconnected above Core table, rendering a duplicate processing/entry surface (`tablesCount: 2`).
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Two separate processing/entry queues (`ConnectedLabUI` for `ORD-SH-*` vs Core for `ORD-2026-*`) on `#testing-results` (`tablesCount: 2`).
- **HUMAN MISTAKES THAT COULD OCCUR:** MLS starts test on wrong table or overlooks STAT connected test below.
- **REAL-WORLD CONSEQUENCES:** Delayed turnaround time (`TAT`) on STAT assays.
- **OBSERVED DEFECTS:** Duplicate table presentation (`tablesCount: 2` on `#testing-results`).
- **POTENTIAL RISKS:** Queue blindness across parallel stores.
- **EXISTING SAFEGUARDS:** STAT highlighting, assigned technician tracking, status transitions (`Pending -> In Progress -> Paused -> Completed`).
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** Duplicate Connected vs Core processing tables on `#testing-results`
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Single unified `Test Processing` queue showing both IPD/OPD & Core lab orders -> `Start` -> `QC Check` -> `Enter Results`.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Technician assignment, analyzer tracking, state progression.
- **RELATED REQUIREMENTS:** LAB-P1-007, Lab Task 10
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`#testing-results`: `tablesCount: 2`, `23` buttons, `7` filter controls).

### LAB TASK 11 (Laboratory Portal — Testing & Results — Quality Control (`QC`) Gating)

- **TASK ID:** LAB TASK 11
- **PORTAL:** Laboratory Portal
- **MODULE:** Testing & Results — Quality Control (`QC`) Gating
- **USER ROLE:** Medical Lab Scientist (`LAB-2042`)
- **REAL-LIFE SITUATION:** Encounter `Not Started`, `QC Failed`, and `QC Passed` states before entering and verifying clinical test results.
- **USER OBJECTIVE:** Prevent releasing any result whose analyzer Level 1 / Level 2 QC failed or has not run.
- **CURRENT WORKFLOW:** Core `TestingResultsModule` checks `assertQcAllows` before Result Entry/Verification (`LAB-UAT-006` verified). **HOWEVER**, `ConnectedLabUI.openResultEntryModal` & `openResultVerificationModal` skip QC validation (`connected-lab-ui.js:728-870`)!
- **ACTUAL ACTIONS PERFORMED:** Inspected `#testing-results` filter triggers (`QC Passed (Level 1 & 2)`, `Pending Final QC`, `Not Started` in `audit_lab_hf_out.json`) AND read [connected-lab-ui.js:728-875](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L728-L875).
- **ACTUAL OBSERVED OUTCOME:** Core `TestingResultsModule` enforces `QC Passed` strictly (`Part I LAB-UAT-006`). **HOWEVER**, `ConnectedLabUI` pre-fills comment `"QC passed (L1/L2); delta check cleared."` as a plain text placeholder (`connected-lab-ui.js:771`) without checking any QC record or blocking `Not Started`/`QC Failed`!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Core enforces QC via `QC Failed` / `QC Passed` badges, while ConnectedLabUI fakes QC mention as an optional comment placeholder!
- **HUMAN MISTAKES THAT COULD OCCUR:** Assuming L1/L2 QC passed on connected order `ORD-SH-*` because placeholder says `"QC passed (L1/L2)"`.
- **REAL-WORLD CONSEQUENCES:** Unvalidated / miscalibrated analyzer results published to doctor & nurse.
- **OBSERVED DEFECTS:** **Confirmed Defect:** `ConnectedLabUI` (`connected-lab-ui.js:728-875`) bypasses QC execution & hard gate.
- **POTENTIAL RISKS:** Out-of-control assay release.
- **EXISTING SAFEGUARDS:** Core `TestingResultsModule` `assertQcAllows` blocks `Not Started` & `QC Failed`; `Phleb` blocked from QC override (`LAB-UAT-006`).
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Route all connected `ORD-SH-*` tests through Core `TestingResultsModule` QC gate + show live inline `QC: Passed / Failed / Pending` pill beside `Enter Results`.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01, CHG-LAB-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Mandatory active L1/L2 QC Pass before Result Entry & Verification; exclude Phlebotomy from QC override.
- **RELATED REQUIREMENTS:** LAB-P1-008, Lab Task 11
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [connected-lab-ui.js:771](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L771) (`placeholder="QC passed (L1/L2)"` without QC validation) vs `audit_lab_hf_out.json` Core QC controls.

### LAB TASK 12 (Laboratory Portal — Testing & Results — Result Entry (`#testing-results/entry`))

- **TASK ID:** LAB TASK 12
- **PORTAL:** Laboratory Portal
- **MODULE:** Testing & Results — Result Entry (`#testing-results/entry`)
- **USER ROLE:** Medical Lab Scientist (`LAB-2042`)
- **REAL-LIFE SITUATION:** Enter numeric and qualitative values (`mg/dL`, `g/dL`, flags), review reference interval & previous delta, save draft, or submit for verification.
- **USER OBJECTIVE:** Enter accurate results on the first try without unit mismatches or accidental early submission.
- **CURRENT WORKFLOW:** Testing & Results -> `Result Entry` tab -> `Enter Result` -> modal opens (`Measured Result Value *`, `Interpretation Flag`, `Entering Tech`, `Workflow Transition`, `Comment`).
- **ACTUAL ACTIONS PERFORMED:** Logged in as `LAB-2042`, opened `#testing-results/entry`, clicked `Enter Result`, inspected live modal fields (`audit_lab_hf2.js`: `entryModal`) and [connected-lab-ui.js:728-783](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L728-L783).
- **ACTUAL OBSERVED OUTCOME:** Core Result Entry supports units, numeric validation (`abc` blocked), abnormal/critical flagging, and draft vs submit. **However**, on `ConnectedLabUI` `openResultEntryModal` (`audit_lab_hf2.js`: **`hasUnits: false`**!), `Measured Result Value *` is a single unconstrained free-text box (`e.g., 142 mg/dL or Negative`), `Entering Tech` is editable free text, and no prior patient result comparison appears in the modal!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Connected modal lacks unit lock (`hasUnits: false`), lacks previous delta value inline, and defaults `Workflow Transition` straight to `Enter & Send to Awaiting Verification`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Typing `14.2` without units or in wrong unit (`mmol/L` vs `mg/dL`), or typing in wrong interpretation flag.
- **REAL-WORLD CONSEQUENCES:** False normal/critical classification sent to physician.
- **OBSERVED DEFECTS:** 1) Connected `openResultEntryModal` lacks locked analyte units (`hasUnits: false` in `audit_lab_hf2.js`) & auto-flag calculation; 2) Unconstrained free-text `Entering Tech` input.
- **POTENTIAL RISKS:** Wrong units / manual flag mismatch.
- **EXISTING SAFEGUARDS:** Core numeric validation & auto-flag computation + Reference Interval banner displayed above input.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** Editable `Entering Tech` text box (bind read-only to logged-in MLS user)
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Single Result Entry Drawer showing **Value + Locked Unit**, **Ref Range + Last Result (Delta)**, **Auto-computed Flag**, `Save Draft` / `Submit for Verification`.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01, CHG-LAB-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Numeric/qualitative validation, units check, ref range display, explicit Draft vs Submit.
- **RELATED REQUIREMENTS:** LAB-P1-009, Lab Task 12
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf2.js`: `mlsTesting.entryModal` (`hasUnits: false`, `hasRef: true`) & [connected-lab-ui.js:741-768](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L741-L768).

### LAB TASK 13 (Laboratory Portal — Critical Result Detection, Panic Alert & Read-Back)

- **TASK ID:** LAB TASK 13
- **PORTAL:** Laboratory Portal
- **MODULE:** Critical Result Detection, Panic Alert & Read-Back
- **USER ROLE:** MLS / Pathologist
- **REAL-LIFE SITUATION:** Enter critical value (`Critical High`), trigger alarm banner/toast, contact ordering clinician, and log mandatory Read-Back verification.
- **USER OBJECTIVE:** Ensure panic results cannot go unnoticed or unacknowledged.
- **CURRENT WORKFLOW:** Result entry with `Critical` triggers `App.playCriticalAlarm()`, increments unacknowledged banner (`Ack Crit` CTA in Connected table or `Review Alerts` in Dashboard/Communications), and requires read-back confirmation.
- **ACTUAL ACTIONS PERFORMED:** Verified `Critical Results (2)` & `Ack Crit` controls in `audit_lab_hf_out.json` & verified `blankReadBackBlocked` (`LAB-UAT-007`) + [connected-lab-ui.js:804-809](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L804-L809).
- **ACTUAL OBSERVED OUTCOME:** Core read-back confirmation requires clinician read-back text (`blankReadBackBlocked=true`) and keeps critical banner locked (`critLockedOn=true`). Duplicate critical alert generation is prevented (`3->3`).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clean banner + inline `Ack Crit`, though `Ack Crit` in `ConnectedLabUI` should restrict to clinical lab roles rather than showing on Phlebotomy worklists.
- **HUMAN MISTAKES THAT COULD OCCUR:** Attempting read-back log without recording clinician callback name/time (guarded by blank check).
- **REAL-WORLD CONSEQUENCES:** Uncommunicated life-threatening lab value.
- **OBSERVED DEFECTS:** Minor: `Ack Crit` rendered even for `LAB-2088` Phlebotomy in `#orders-queue` connected table.
- **POTENTIAL RISKS:** Delayed physician notification if critical notification buried in `#communications` tab 4.
- **EXISTING SAFEGUARDS:** Mandatory read-back verification, deduplicated alert count, persistent critical banner lock.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Auto-open `Critical Read-Back & MD Notify` prompt immediately upon Pathologist/MLS critical entry or verification.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Non-empty clinician read-back confirmation & timestamped notification log.
- **RELATED REQUIREMENTS:** LAB-P1-011, Lab Task 13
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`Ack Crit`, `Critical Results (2)`), `LAB-UAT-006/007`.

### LAB TASK 14 (Laboratory Portal — Pathologist Verification & Correction Return (`#testing-results/verify`))

- **TASK ID:** LAB TASK 14
- **PORTAL:** Laboratory Portal
- **MODULE:** Pathologist Verification & Correction Return (`#testing-results/verify`)
- **USER ROLE:** Pathologist (`LAB-2001`) vs Non-Pathologist (`LAB-2088`)
- **REAL-LIFE SITUATION:** Pathologist reviews `Awaiting Verification` results, returns one questionable result to bench for repeat check, reviews revised result, and completes authorized verification — WHILE system must block Phlebotomy/MLS from signing off.
- **USER OBJECTIVE:** Enforce strict Pathologist-only verification & version history.
- **CURRENT WORKFLOW:** Core `Result Verification` enforces `canVerifyResults` & preserves correction history (`corrHist=1` in `LAB-UAT-006`). **HOWEVER**, `ConnectedLabUI.openResultVerificationModal` (`connected-lab-ui.js:825-869`) hardcodes `const verifier = "Dr. Hannah Sterling, MD, FCAP";`, renders editable text field `#verifySignatory`, and lets ANY role (`LAB-2088` Phlebotomy!) verify & publish `ORD-SH-*`!
- **ACTUAL ACTIONS PERFORMED:** Inspected `#testing-results/verify` in `audit_lab_hf2.js` (`verifyModal.opened=true, checks=[]`) AND read [connected-lab-ui.js:825-875](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L825-L875).
- **ACTUAL OBSERVED OUTCOME:** Core `TestingResultsModule` verification works strictly & cleanly. **CRITICAL DEFECT CONFIRMED LIVE:** `ConnectedLabUI` lacks `Auth.getCurrentUser()?.canVerifyResults` check, hardcodes Dr. Sterling's name into `#verifySignatory` editable text input even if a Phlebotomy Tech clicks it, and exposes `Verify & Publish` button on Phlebotomy view (`audit_lab_hf_out.json` lines 394)!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Pathologist sees both Core & Connected verification rows cleanly, **but** silent role-bypass in `ConnectedLabUI` & editable signatory box are severe clinical hazards.
- **HUMAN MISTAKES THAT COULD OCCUR:** Non-pathologist (`MLS` or `Phlebotomy`) accidentally clicks `Verify & Publish` in connected top panel under pressure, publishing unreviewed result under Dr. Hannah Sterling's hardcoded name!
- **REAL-WORLD CONSEQUENCES:** Fraudulent/forged Pathologist signature (`SIG-*`) attached to wrong/preliminary clinical report.
- **OBSERVED DEFECTS:** **CRITICAL P0 DEFECT:** `connected-lab-ui.js:825-869` fails to check `canVerifyResults` & pre-fills hardcoded `"Dr. Hannah Sterling, MD, FCAP"` inside editable `#verifySignatory` input for ANY logged-in role!
- **POTENTIAL RISKS:** Unauthorized diagnostic release & forged medical signature.
- **EXISTING SAFEGUARDS:** Core `TestingResultsModule` enforces `user.canVerifyResults` & immutable digital signature hash.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** Editable `#verifySignatory` text box (always derive from verified `Auth.getCurrentUser()`)
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Enforce `canVerifyResults` in `ConnectedLabUI` + unify into 1 `Result Verification` view showing Sample+QC+Previous Delta+Attestation checkbox (unchecked) -> `Verify & Sign`.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-02, CHG-LAB-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Strict Pathologist-only authority, return-for-correction loop, immutable version audit.
- **RELATED REQUIREMENTS:** LAB-P1-010, Lab Task 14, Part IV Sec 5.3
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [connected-lab-ui.js:828-869](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js#L828-L869), `audit_lab_hf_out.json` (`Verify & Publish` rendered to `LAB-2088`).

### LAB TASK 15 (Laboratory Portal — Reports & Catalogue — Publish & Download Final Report (`#reports-catalogue`))

- **TASK ID:** LAB TASK 15
- **PORTAL:** Laboratory Portal
- **MODULE:** Reports & Catalogue — Publish & Download Final Report (`#reports-catalogue`)
- **USER ROLE:** Pathologist / Lab Staff
- **REAL-LIFE SITUATION:** Publish signed report (`ORD-2026-4101`), view/print/download `%PDF-1.4`, and confirm unreleased orders cannot be exported as final.
- **USER OBJECTIVE:** Open & download the final verified PDF right after sign-off without searching the patient again.
- **CURRENT WORKFLOW:** After Pathologist verification sign-off in Core `TestingResultsModule`, post-signoff modal directly offers `View / Print / Download Signed PDF`; OR visit `Reports & Catalogue` -> `Laboratory Reports (1)` -> `View / Print` / `Download PDF` / `Doctor Report`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#reports-catalogue` buttons (`View / Print`, `Download PDF`, `Doctor Report`, `Multi-Test Combined Patient Report`) in `audit_lab_hf_out.json` & verified Core PDF payload evidence (`LAB-UAT-007`: `%PDF-1.4`, `4535` bytes).
- **ACTUAL OBSERVED OUTCOME:** Finalized PDF reports include patient ID, order, analytes, historical reference ranges (`histRangePreserved=true`), and digital signature (`SIG-*`). Minor: `#reports-catalogue` renders both Core and Connected report actions (`tablesCount: 2`).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 1–2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Post-signoff contextual CTA eliminates redundant patient search; only dual table (`Core` vs `Connected`) needs merging.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`Pending Verification` reports excluded from final PDF export).
- **REAL-WORLD CONSEQUENCES:** Low risk.
- **OBSERVED DEFECTS:** Duplicate tables on `#reports-catalogue` (`tablesCount: 2`).
- **POTENTIAL RISKS:** Downloading single-test PDF when patient has combined multi-test report available.
- **EXISTING SAFEGUARDS:** Verified-only PDF lock, digital signature stamp, immutable historical reference range.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Merge Core & Connected published reports into 1 table + keep post-signoff `Download Signed PDF` CTA.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never export unverified results as final; preserve digital signature & exact historical units/ranges.
- **RELATED REQUIREMENTS:** LAB-P1-012, Lab Task 15
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`#reports-catalogue`: `tablesCount: 2`), `MEDORA_REAL_WORLD_UAT_REPORT.md` line 86.

### LAB TASK 16 (Laboratory Portal — Historical Results & Longitudinal Comparison)

- **TASK ID:** LAB TASK 16
- **PORTAL:** Laboratory Portal
- **MODULE:** Historical Results & Longitudinal Comparison
- **USER ROLE:** Pathologist / MLS
- **REAL-LIFE SITUATION:** Compare today's serum potassium/troponin with earlier reports whose lab reference range changed in Catalogue.
- **USER OBJECTIVE:** Compare prior results directly without being misled by updated catalogue intervals.
- **CURRENT WORKFLOW:** Reports & Catalogue -> `Laboratory Reports` -> `All Patients` filter / `Multi-Test Combined Patient Report` or `Patients & Care` -> `View Reports & Info`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `Multi-Test Combined Patient Report` & `All Patients` filter in `audit_lab_hf_out.json` + verified historical range preservation (`LAB-UAT-007`).
- **ACTUAL OBSERVED OUTCOME:** Historical reference range snapshot stays intact (`histRangePreserved=true`) even when Catalogue updates normal limits. Trend/comparison is accessible inside `Reports & Catalogue`, though opening historical trend directly from the Result Verification modal would save clicks during Pathologist sign-off.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Pathologist reviewing a result in `#testing-results/verify` has to leave or open `#reports-catalogue` separately if comparing a multi-week longitudinal trend.
- **HUMAN MISTAKES THAT COULD OCCUR:** Comparing values across different assay methods/units without reading stored historical reference range.
- **REAL-WORLD CONSEQUENCES:** Misjudged delta trend during sign-off.
- **OBSERVED DEFECTS:** None functionally broken (`histRangePreserved=true`).
- **POTENTIAL RISKS:** Context switching during Pathologist verification.
- **EXISTING SAFEGUARDS:** Per-report historical unit and reference-range snapshot immutability.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Embed compact `Last 2 Prior Results` strip directly inside `Result Entry` & `Pathologist Verification` modal.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Snapshot original unit, date, and historical reference range on every historical entry.
- **RELATED REQUIREMENTS:** LAB-P1-013, Lab Task 16
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`#reports-catalogue`) & `LAB-UAT-007` (`histRangePreserved=true`).

### LAB TASK 17 (Laboratory Portal — Laboratory Appointments (`#orders-queue/appointments`))

- **TASK ID:** LAB TASK 17
- **PORTAL:** Laboratory Portal
- **MODULE:** Laboratory Appointments (`#orders-queue/appointments`)
- **USER ROLE:** Phlebotomy / Front Desk Lab Tech
- **REAL-LIFE SITUATION:** Schedule standard collection, walk-in, home sample draw, or care program draw; reschedule or cancel.
- **USER OBJECTIVE:** Book valid non-conflicting slots fast without 4 redundant creation modals.
- **CURRENT WORKFLOW:** `Orders & Queue` -> `Appointments (2)` renders **4 separate creation buttons**: `Schedule Sample Collection`, `Walk-in Registration`, `Home Sample Collection`, `Care Program Appointment`!
- **ACTUAL ACTIONS PERFORMED:** Inspected `#orders-queue/appointments` in `audit_lab_hf_out.json` (lines 499–529) & cross-checked `LAB-UAT-008` double-booking finding.
- **ACTUAL OBSERVED OUTCOME:** 4 separate buttons trigger overlapping forms, AND `LAB-UAT-008` previously proved the scheduler allows double-booking the exact same date+time bay (`apptDoubleBookBlocked=false`)!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** 4 creation buttons for 1 concept (`Schedule Appointment` with Type: `Standard / Walk-In / Home Draw / Care Program`) + absence of bay conflict check.
- **HUMAN MISTAKES THAT COULD OCCUR:** Double-booking phlebotomy chair at 09:00 AM or opening wrong appointment modal.
- **REAL-WORLD CONSEQUENCES:** OPD waiting room bottleneck & patient complaints.
- **OBSERVED DEFECTS:** 1) Double-booking same date+time slot permitted (`apptDoubleBookBlocked=false`); 2) 4 redundant `+ Appointment` buttons.
- **POTENTIAL RISKS:** Slot collision & overloaded phlebotomy bays.
- **EXISTING SAFEGUARDS:** Appointment ID & Walk-In / Home tag visibility.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Consolidate 4 buttons (`Schedule`, `Walk-in`, `Home`, `Care Program`) into 1 `+ New Appointment` form with `Visit Type` selector
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** 1 `+ New Appointment` button -> Pick `Type (Scheduled / Walk-In / Home / Care Program)` -> Show available non-conflicting bays -> Save.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-06
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Available slot collision check; Home address / Care Program link where applicable.
- **RELATED REQUIREMENTS:** LAB-P1-018, Lab Task 17
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json`: `T17_appts.buttons` (all 4 buttons listed live) + `LAB-UAT-008` (`apptDoubleBookBlocked=false`).

### LAB TASK 18 (Laboratory Portal — Patients & Care (`#patients-care`) & Consent (`#consent`))

- **TASK ID:** LAB TASK 18
- **PORTAL:** Laboratory Portal
- **MODULE:** Patients & Care (`#patients-care`) & Consent (`#consent`)
- **USER ROLE:** MLS / Pathologist
- **REAL-LIFE SITUATION:** Review clinical context, care program links, RPM readings, and consent status for `PT-1002 Priya Patel` (`Consent Restricted`) directly when verifying a cardiac marker.
- **USER OBJECTIVE:** Check patient eligibility/consent without risking unauthorized diagnosis disclosure.
- **CURRENT WORKFLOW:** Sidebar -> `Patients & Care` (`Patient Info 5`, `Care Programs 3`, `Request Clinical Data Access`, `View Reports & Info`) OR `#consent` (5 tabs, `Upload`, `Request`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#patients-care` & `#consent` in `audit_lab_hf_out.json` (lines 97–110, 274–299) & verified `PT-1002` masking (`LAB-UAT-007`).
- **ACTUAL OBSERVED OUTCOME:** `PT-1002` masks restricted diagnosis cleanly (`leaksDiag=false`) and displays `Request Clinical Data Access`; `#consent` offers clean status tabs (`Pending 1`, `Verified 4`, `Missing 1`, `Rejected/Expired 1`). Minor friction: lab staff must leave `#orders-queue` / `#testing-results` to inspect patient consent details unless viewing via Order Details.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clear privacy protections; only small friction jumping from Order -> `Patients & Care` -> Order.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal due to restricted mask.
- **REAL-WORLD CONSEQUENCES:** Low risk.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Minor delay verifying missing consent.
- **EXISTING SAFEGUARDS:** Diagnosis masking (`Consent Restricted`), consent status gating, audit log.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Show `Consent: Verified / Missing` pill + `Open Patient Summary` drawer inside active Order Workspace.
- **EXACT PROPOSED UI CHANGES:** Keep As Is (Add Patient Summary drawer link inside Order)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Restricted privacy masking & auditable access requests.
- **RELATED REQUIREMENTS:** LAB-P1-026, Lab Task 18
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`#patients-care` & `#consent`) + `LAB-UAT-007`.

### LAB TASK 19 (Laboratory Portal — Test Catalogue (`#reports-catalogue` -> `Test Catalogue`))

- **TASK ID:** LAB TASK 19
- **PORTAL:** Laboratory Portal
- **MODULE:** Test Catalogue (`#reports-catalogue` -> `Test Catalogue`)
- **USER ROLE:** Pathologist / Senior MLS
- **REAL-LIFE SITUATION:** Review LOINC/CPT test spec, specimen tube requirement, price, and reference range, and test updating a reference interval.
- **USER OBJECTIVE:** Update catalogue safely without mutating published historical lab reports.
- **CURRENT WORKFLOW:** Reports & Catalogue -> Tab 3 `Test Catalogue (6)` -> Edit test details / pricing / ranges.
- **ACTUAL ACTIONS PERFORMED:** Verified `Test Catalogue 6` tab presence (`audit_lab_hf_out.json` line 214) & earlier verified snapshot preservation on existing orders (`ORD-2026-4118`) and reports (`LAB-UAT-004`, `LAB-UAT-007`).
- **ACTUAL OBSERVED OUTCOME:** Historical order charges and published report reference ranges stay cleanly isolated from Catalogue updates.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Grouping `Laboratory Reports`, `Operational Reports`, and `Test Catalogue` under 1 module works adequately, though `Test Catalogue` is configuration rather than reporting.
- **HUMAN MISTAKES THAT COULD OCCUR:** Phlebotomy/junior tech mistakenly editing reference range if role-gated improperly (verify role lock).
- **REAL-WORLD CONSEQUENCES:** Wrong future normal ranges if edited carelessly.
- **OBSERVED DEFECTS:** None on historical snapshot immutability.
- **POTENTIAL RISKS:** Unintended config edit without role warning.
- **EXISTING SAFEGUARDS:** Historical order price & report reference-range immutability.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Separate Catalogue `Basic Info & Tube` vs `Reference Ranges & Billing` collapsible sections; restrict edit to Pathologist/Lab Admin.
- **EXACT PROPOSED UI CHANGES:** Keep As Is (Minor collapsible advanced section)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Immutable historical order charges & report reference intervals.
- **RELATED REQUIREMENTS:** LAB-P1-016, Lab Task 19
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`Test Catalogue 6`) + `MEDORA_REAL_WORLD_UAT_REPORT.md` lines 83, 86.

### LAB TASK 20 (Laboratory Portal — Inventory Requests & Billing Status (`#operations`))

- **TASK ID:** LAB TASK 20
- **PORTAL:** Laboratory Portal
- **MODULE:** Inventory Requests & Billing Status (`#operations`)
- **USER ROLE:** Lab Tech / MLS
- **REAL-LIFE SITUATION:** Reagents run low during rush (`3 Low` badge) or an analyzer malfunctions; submit inventory request or issue report without full warehouse purchasing complexity.
- **USER OBJECTIVE:** Submit reagent/supply/equipment issue requests cleanly within request-only scope.
- **CURRENT WORKFLOW:** Sidebar `Inventory & Billing` (`#operations`) -> Tab 1 `Inventory Requests (3 Low)` -> `New Request`, `Report Equipment Issue`, plus row `Request` buttons (`13` visible buttons, 3 filters).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#operations` in `audit_lab_hf_out.json` (lines 224–245) + verified `LAB-UAT-004`/`008` negative quantity block.
- **ACTUAL OBSERVED OUTCOME:** Clean request-only scope (`negQtyBlocked=true`), read-only Billing Status on Tab 2 (`Billing Status (Read-Only) 6`). Having both `New Request` AND `Report Equipment Issue` separates reagent vs hardware request unnecessarily.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Moderate filter count + 2 request buttons (`New Request`, `Report Equipment Issue`).
- **HUMAN MISTAKES THAT COULD OCCUR:** Entering negative quantity (blocked cleanly) or wrong reagent category.
- **REAL-WORLD CONSEQUENCES:** Stockout delay.
- **OBSERVED DEFECTS:** None (`negQtyBlocked=true`, billing read-only).
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Request-only scope (no billing/ERP write), quantity > 0 validation.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Combine `New Request` & `Report Equipment Issue` into 1 `+ New Lab Request` modal with `Request Type` (`Reagent / Consumable / Equipment Issue`)
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Row `Request Restock` pre-fills item OR `+ New Lab Request` -> Choose Category -> Quantity/Issue -> Submit.
- **EXACT PROPOSED UI CHANGES:** CHG-LAB-07
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Request-only boundary; positive quantity validation.
- **RELATED REQUIREMENTS:** LAB-P1-017, LAB-P1-019, Lab Task 20
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`#operations`: `New Request`, `Report Equipment Issue`, `Billing Status (Read-Only) 6`).

### LAB TASK 21 (Laboratory Portal — Messages, Communications & Notifications (`#communications`))

- **TASK ID:** LAB TASK 21
- **PORTAL:** Laboratory Portal
- **MODULE:** Messages, Communications & Notifications (`#communications`)
- **USER ROLE:** All Lab Roles
- **REAL-LIFE SITUATION:** Review physician order clarifications, recollection requests, appointment reminders, and report-ready notices.
- **USER OBJECTIVE:** Jump straight from a notification/message to the exact Order Workspace without manual re-search.
- **CURRENT WORKFLOW:** Sidebar -> `Messages & Alerts` (`#communications`) shows **5 overlapping sub-tabs**: `Doctor Chat (3)`, `Patient Comms (3)`, `Notifications (6)`, `Critical Results (2)`, `Clinical Alerts (2)` alongside contextual buttons (`Open Order Workspace`, `Send Result Notification`, `Request Sample Recollection`, `Clarify Test Orders`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#communications` in `audit_lab_hf_out.json` (lines 246–272).
- **ACTUAL OBSERVED OUTCOME:** Contextual action buttons (`Open Order Workspace`, `Request Sample Recollection`) exist inside chat! **However**, 5 overlapping tabs (`Notifications (6)` + `Critical Results (2)` + `Clinical Alerts (2)` + Header Bell) fragment alerts across 4 places.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** 5 tabs (`Notifications`, `Critical Results`, `Clinical Alerts`, `Doctor Chat`, `Patient Comms`) create uncertainty where to look first.
- **HUMAN MISTAKES THAT COULD OCCUR:** Checking `Notifications (6)` and missing an unacknowledged critical alert under `Critical Results (2)` or `Clinical Alerts (2)`.
- **REAL-WORLD CONSEQUENCES:** Missed recollection/clarification message.
- **OBSERVED DEFECTS:** Fragmented 3-way alert tabs (`Notifications` vs `Critical Results` vs `Clinical Alerts`).
- **POTENTIAL RISKS:** Alert fatigue & missed clinical communication.
- **EXISTING SAFEGUARDS:** Direct `Open Order Workspace` deep-link inside message panel.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** Combine `Critical Results (2)` + `Clinical Alerts (2)` + `Notifications (6)` into 1 priority-sorted `Alerts & Notifications` tab (`Critical` pinned top)
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Merge to 3 clean tabs: `Alerts & Critical (Pinned)`, `Doctor Comms`, `Patient Comms` -> Click item opens Order directly.
- **EXACT PROPOSED UI CHANGES:** CHG-COM-03
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never auto-clear Critical Results; preserve Order ID & MD thread audit.
- **RELATED REQUIREMENTS:** Lab Task 21, Sec 38
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`#communications`: 5 tabs listed live).

### LAB TASK 22 (Laboratory Portal — Operational Reports (`#reports-catalogue` -> `Operational Reports`))

- **TASK ID:** LAB TASK 22
- **PORTAL:** Laboratory Portal
- **MODULE:** Operational Reports (`#reports-catalogue` -> `Operational Reports`)
- **USER ROLE:** Pathologist / Lab Lead
- **REAL-LIFE SITUATION:** Generate daily/monthly TAT, QC failure, rejection, and test-volume operational reports and export CSV.
- **USER OBJECTIVE:** Select any operational report, apply date/section filters, inspect totals accurately, and export.
- **CURRENT WORKFLOW:** `Reports & Catalogue` -> Tab 2 `Operational Reports` -> dropdown (`Daily Tests`, plus 8 other operational report presets) -> Date Range & Status filters -> `Export CSV Report`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `Operational Reports` live in `audit_lab_hf2.js` (`Daily Tests — Summary Breakdown (8 rows)` + `Export CSV Report`) and cross-checked `LAB-UAT-008` (all 9 operational reports accurate).
- **ACTUAL OBSERVED OUTCOME:** Clean, consistent report pattern showing exact row counts & facility scoping (`City General Hospital Lab • Last 7 Days`) with CSV export; no misleading blank KPI totals.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Consistent 1-page selector; good reusable design pattern.
- **HUMAN MISTAKES THAT COULD OCCUR:** Forgetting Date Range defaults to `Last 7 Days` when pulling monthly stats (clear banner pill mitigates this).
- **REAL-WORLD CONSEQUENCES:** Wrong period reporting if filter ignored.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Active facility & date-range header clearly printed above breakdown table.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (add `Print / PDF` button alongside `Export CSV Report` for consistency with Clinical Reports).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Verified totals, facility scoping, date-range disclosure.
- **RELATED REQUIREMENTS:** LAB-P1-023, Lab Task 22
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf2.js` (`pathologist.opsReports`) & `LAB-UAT-008`.

### LAB TASK 23 (Laboratory Portal — Personal Roster, Leave & Settings (`#my-duty-roster` & `#settings`))

- **TASK ID:** LAB TASK 23
- **PORTAL:** Laboratory Portal
- **MODULE:** Personal Roster, Leave & Settings (`#my-duty-roster` & `#settings`)
- **USER ROLE:** All Lab Roles
- **REAL-LIFE SITUATION:** Check assigned lab bench shift, upcoming schedule, personal leave request, swap request, notification preferences, and profile.
- **USER OBJECTIVE:** Keep personal schedule/leave separated from lab configuration without adding main sidebar clutter.
- **CURRENT WORKFLOW:** Profile `#profilePillBtn` -> `My Duty Roster` (`#my-duty-roster`) OR Sidebar `Settings` (`Profile Settings`, `Leave & Holidays`, `Notification Preferences`, `Language`, `Change Password`, `Audit Log`, `Logout`). Note: `Barcode Printers & Report Formats` was REMOVED (`hasPrintersTab: false`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#settings` (`audit_lab_hf_out.json` lines 301–319 & `T23_settings`) confirming `hasPrintersTab: false` and checking profile menu.
- **ACTUAL OBSERVED OUTCOME:** `Barcode Printers & Report Formats` is cleanly gone, Profile -> `My Duty Roster` works cleanly outside main sidebar, and settings tabs remain clearly organized. Same minor issue as Nurse/HR: `Leave & Holidays` lives inside `Settings` while `My Duty Roster` & swaps sit under Profile.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Personal roster and settings cleanly exclude printer/report clutter; only Leave sits inside Settings rather than beside `My Duty Roster`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Low risk.
- **OBSERVED DEFECTS:** Note: `audit_lab_hf2.js` caught `#toastContainer .toast-success` temporarily intercepting pointer clicks over `#profilePillBtn` immediately after login!
- **POTENTIAL RISKS:** Top-right toast notification blocking header Profile dropdown for ~2–3 seconds after action.
- **EXISTING SAFEGUARDS:** Auto-bound employee ID in `My Duty Roster`; immutable audit log read-only.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Move `#toastContainer` to bottom-right so toasts never overlap `#profilePillBtn` / `#headerNotifBtn`; unify `Leave` link inside `My Duty Roster` + Profile menu.
- **EXACT PROPOSED UI CHANGES:** CHG-COM-02, CHG-COM-04
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Employee ID match in roster, immutable audit log, clear Leave Pending vs Approved state.
- **RELATED REQUIREMENTS:** Lab Task 23, Lab Printers removal, Part 12 Sec 35
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_lab_hf_out.json` (`T23_settings.hasPrintersTab: false`) & `audit_lab_hf2.js` (`#toastContainer` intercepted `#profilePillBtn`).

### HR TASK 01 (HR & Payroll Portal — Dashboard (`#dashboard`))

- **TASK ID:** HR TASK 01
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Dashboard (`#dashboard`)
- **USER ROLE:** HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** HR Administrator opens portal managing 1,000+ hospital employees across Nursing, Lab, Pharmacy, Medicine, with expiring licences, attendance exceptions, pending leaves, and active payroll.
- **USER OBJECTIVE:** See urgent HR action items immediately instead of passive metrics.
- **CURRENT WORKFLOW:** Login (Email/ID + Pass + OTP auto-filled) -> `#dashboard` displays Critical HR Alert banner (`Nurse Ama Darko - valid licence required` with `Review & Fix` / `Licence Desk`) + 4 KPI cards (`Active Staff`, `Pending HR Actions`, `Exceptions & Conflicts`, `Active Payroll Run`) + `Today's Priority HR Queue (13)` table with direct action buttons (`Renew Licence`, `Review Leave`, `Resolve`, `Fix`).
- **ACTUAL ACTIONS PERFORMED:** Logged into `HR-1001`, inspected `#dashboard` DOM (`audit_hr_hf_out.json` lines 129–156 & `T01_dash` lines 416–420).
- **ACTUAL OBSERVED OUTCOME:** Very effective actionable Dashboard! Surfaces critical licence alert banner + `Today's Priority HR Queue (13)` with category pills (`All`, `Urgent/Overdue`, `Leaves`, `Licences`) and direct inline CTAs (`Review Leave`, `Renew Licence`, `Resolve`), plus quick `+ Add Staff` / `Run Payroll`.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 1–2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clean action queue; well-suited for busy HR shift start.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`Urgent / Overdue` filter pre-sorted clearly).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Under 1,000+ staff, `More Filters` should ensure fast Dept filtering inside Priority Queue.
- **EXISTING SAFEGUARDS:** Critical licence expiry surfaced at top with direct fix link.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Preserve actionable queue & critical HR banner pattern as gold standard for other portals).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Critical licence expiry alert & direct action links.
- **RELATED REQUIREMENTS:** HR-P1-002, HR Task 01
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#dashboard`: `Today's Priority HR Queue (13)`, `CRITICAL HR ALERT`).

### HR TASK 02 (HR & Payroll Portal — Recruitment & Hiring (`#recruitment` — Job Requests))

- **TASK ID:** HR TASK 02
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Recruitment & Hiring (`#recruitment` — Job Requests)
- **USER ROLE:** Dept Manager / HR Exec / HR Admin
- **REAL-LIFE SITUATION:** Create a vacancy requisition (`JOB-002`) requiring Departmental Manager approval BEFORE HR final approval & job posting.
- **USER OBJECTIVE:** Enforce 2-stage sequential requisition approval (`Pending Dept Approval` -> `Pending HR Approval` -> `Posted`).
- **CURRENT WORKFLOW:** `Recruitment & Hiring` -> `Job Requisitions & Approvals` -> `+ Create Job Request` -> `Approve & Post`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#recruitment` DOM (`audit_hr_hf_out.json` lines 157–173) and cross-verified `recruitment-exit.js:111-169` (`Part IV Sec 7.2`).
- **ACTUAL OBSERVED OUTCOME:** Vacancy form & approval list work, **HOWEVER**: Part IV code trace verified `approveJob` skips the intermediate `Department Manager Approve` step (`Pending Department Approval` jumps straight to `HR Approved (Posted)` in 1 click under `canApproveRecruitment`)!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Approval UI lacks visible 2-step sign-off indicator distinguishing `Dept Manager` approval from `HR Exec/Admin` posting authorization.
- **HUMAN MISTAKES THAT COULD OCCUR:** HR posts a clinical vacancy before Department Head confirmed budget/headcount need.
- **REAL-WORLD CONSEQUENCES:** Unauthorized recruitment / duplicate headcount posting.
- **OBSERVED DEFECTS:** **Confirmed Gap:** `approveJob` collapses 2-stage (`Dept Manager` -> `HR Admin/Exec`) approval into 1 step (`Part IV Sec 7.2`).
- **POTENTIAL RISKS:** Bypass of departmental manager hiring sign-off.
- **EXISTING SAFEGUARDS:** `canApproveRecruitment` capability check.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep 1 requisitions list; render stage-appropriate CTA: if `Pending Dept Approval` -> `Dept Manager Approve` (by `MGR-1001`); then -> `HR Approve & Post` (by `HR Admin/Exec`).
- **EXACT PROPOSED UI CHANGES:** CHG-HR-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Separate Departmental & HR approvals with timestamps.
- **RELATED REQUIREMENTS:** HR-P1-003, HR Task 02, Part IV Sec 7.2
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#recruitment`) & `MEDORA_REAL_WORLD_UAT_REPORT.md` line 584.

### HR TASK 03 (HR & Payroll Portal — Recruitment — Candidate Pipeline & Offer Onboarding (`#recruitment`))

- **TASK ID:** HR TASK 03
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Recruitment — Candidate Pipeline & Offer Onboarding (`#recruitment`)
- **USER ROLE:** HR Admin / HR Exec
- **REAL-LIFE SITUATION:** Advance applicant through Shortlist -> Interview -> Selected -> Offer -> Offer Accepted -> Start Onboarding (`CAN-001` Pharm. Selorm).
- **USER OBJECTIVE:** Move accepted candidate straight into onboarding without re-typing candidate details.
- **CURRENT WORKFLOW:** `Recruitment & Hiring` -> `Candidate Pipeline` -> `Manage` / `Start Onboarding` CTA right on Offer-Accepted row.
- **ACTUAL ACTIONS PERFORMED:** Verified `#recruitment` live DOM buttons (`+ Add Candidate`, `Candidate Pipeline`, `Start Onboarding`, `Manage` in `audit_hr_hf_out.json`).
- **ACTUAL OBSERVED OUTCOME:** Full 9-stage pipeline works cleanly and `Start Onboarding` appears right on `Offer Accepted` rows (`CAN-001` -> pre-populates onboarding draft `DRAFT-101`!).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Simulated local candidate/onboarding handoff (`recruitmentJobs`, `candidates`, `onboardingDrafts`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clean row CTA (`Start Onboarding`) carries candidate data automatically.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`Reject` vs `Shortlist` clear; duplicate onboarding guarded by candidate/MPI linkage).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Minimal.
- **EXISTING SAFEGUARDS:** Pre-filled candidate handoff, stage history.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Candidate stage audit & duplicate hire prevention.
- **RELATED REQUIREMENTS:** HR-P1-003, HR Task 03
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#recruitment`: `Start Onboarding` CTA) & [data.js:259-288](file:///s:/medora/hr-payroll-portal/js/data.js#L259-L288).

### HR TASK 04 (HR & Payroll Portal — Onboarding — Register First-Time Employee (`MPI`))

- **TASK ID:** HR TASK 04
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Onboarding — Register First-Time Employee (`MPI`)
- **USER ROLE:** HR Admin (`HR-1001`) vs Non-authorized (`HR-1002`)
- **REAL-LIFE SITUATION:** Onboard a new graduate who has no Medora Professional Identity (`MPI`), verify identity registration permission (`canRegisterProfessionalIdentity`), enter employment, compensation, docs, and payment info.
- **USER OBJECTIVE:** Prevent duplicate identities and enforce role authority on new MPI registration.
- **CURRENT WORKFLOW:** Staff Directory -> `Add Staff (Link Identity)` -> Option 2 Register First-Time Identity (or submit `identityRegistrationRequests` like `IDREQ-101` when unauthorized) -> multi-step onboarding wizard.
- **ACTUAL ACTIONS PERFORMED:** Verified `#staff` `Add Staff (Link Identity)` CTA (`audit_hr_hf_out.json`), `canRegisterProfessionalIdentity` flags across 7 accounts, and seeded `IDREQ-101` in [data.js:44,290-300](file:///s:/medora/hr-payroll-portal/js/data.js#L290-L300).
- **ACTUAL OBSERVED OUTCOME:** Clean separation of `Link Existing MPI` vs `Register New MPI` with authorization gate (`Payroll Officer` creates `Pending Identity Verification` request instead of direct MPI creation). Draft saving (`onboardingDrafts`) prevents data loss.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Simulated Medora Professional Identity registry (`professionalIdentities`, `identityRegistrationRequests`))_
- **CURRENT CLICK COUNT:** 5–7
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Wizard asks multiple mandatory sections (`Personal/MPI`, `Employment`, `Compensation`, `Payment`, `Documents`) — inherently rich but could auto-hide non-relevant fields per compensation model & role.
- **HUMAN MISTAKES THAT COULD OCCUR:** Creating new MPI without searching existing professionals first; activating staff with unverified Bank or Licence.
- **REAL-WORLD CONSEQUENCES:** Duplicate professional identity or blocked first payroll run.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Duplicate registration if name/phone search skipped.
- **EXISTING SAFEGUARDS:** `canRegisterProfessionalIdentity` permission gate, draft persistence (`onboardingDrafts`), payment/document status checks.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** Hide non-selected compensation fields dynamically inside Step 3 (e.g., hide `Per-Hour`, `Per-Patient` when `Fixed Monthly Salary` chosen)
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Check Existing MPI First (default Search) -> Only if Not Found allow `New Identity` -> Auto-adapt Compensation & Document Checklist to Role -> Save Draft / Complete.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-02 (Dynamic comp & doc relevance in onboarding)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 4–5
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Duplicate MPI check, authority gate for new MPI, mandatory licence/bank readiness flags.
- **RELATED REQUIREMENTS:** HR-P1-003, HR Task 04
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#staff` button), [data.js:27-105,259-301](file:///s:/medora/hr-payroll-portal/js/data.js#L259-L301).

### HR TASK 05 (HR & Payroll Portal — Onboarding — Hire Existing Medora Professional (`MPI`))

- **TASK ID:** HR TASK 05
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Onboarding — Hire Existing Medora Professional (`MPI`)
- **USER ROLE:** HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** Hire existing professional (`MPI-GH-1009` Dr. Nana Ama Tetteh) who already has verified Ghana Card & MBChB degree (`IDOC-1009-1`, `IDOC-1009-2`) in Medora registry.
- **USER OBJECTIVE:** Auto-populate personal identity and reuse verified documents without forcing re-upload.
- **CURRENT WORKFLOW:** Staff Directory -> `Add Staff (Link Identity)` -> Option 1 Existing MPI lookup -> selects `MPI-GH-1009` -> auto-fills demographics & links `identityDocuments` -> complete local hospital employment/comp/bank.
- **ACTUAL ACTIONS PERFORMED:** Verified `professionalIdentities` + `identityDocuments` linkage (`IDOC-1009-1/2`) in [data.js:192-256](file:///s:/medora/hr-payroll-portal/js/data.js#L192-L256) and existing MPI UI button in `#staff`.
- **ACTUAL OBSERVED OUTCOME:** Clean prototype reuse of personal demographics & `identityDocuments` (`Verified` badge carried automatically without forcing re-upload of national ID/degree!).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Simulated MPI registry document reuse)_
- **CURRENT CLICK COUNT:** 4–5
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Multi-field form, well assisted by automatic MPI pre-fill.
- **HUMAN MISTAKES THAT COULD OCCUR:** Linking wrong person if two professionals share a name (mitigated by `MPI ID` + `Licence #` + `Phone` shown in lookup).
- **REAL-WORLD CONSEQUENCES:** Mismatched employment history.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Wrong MPI link if search lacks unique identifier check.
- **EXISTING SAFEGUARDS:** `MPI-GH-*` ID + Primary Council + Phone disambiguation + read-only verified MPI doc provenance.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** MPI uniqueness, read-only MPI source identity docs.
- **RELATED REQUIREMENTS:** HR-P1-003, HR Task 05
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [data.js:192-256](file:///s:/medora/hr-payroll-portal/js/data.js#L192-L256) & `audit_hr_hf_out.json` (`#staff`).

### HR TASK 06 (HR & Payroll Portal — Staff Directory (`#staff`) at 1,000+ Employee Scale)

- **TASK ID:** HR TASK 06
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Staff Directory (`#staff`) at 1,000+ Employee Scale
- **USER ROLE:** HR Admin / Payroll Officer
- **REAL-LIFE SITUATION:** Find an employee among 1,010 staff (350 nurses + 3 duplicate `Mensah Kwame` entries) in a large hospital.
- **USER OBJECTIVE:** Locate exact right employee fast using ID/name/department without opening the wrong person's record.
- **CURRENT WORKFLOW:** Sidebar -> `Staff Directory` (`#staff`) -> Search by `Staff ID, Name, or MPI ID` + Department `<select>` filter -> paginated rows (8/page) -> click `Inspect`.
- **ACTUAL ACTIONS PERFORMED:** Injected 1,000 synthetic staff records (total `1,010` including 3x `Mensah Kwame` & 350 nurses) in isolated browser state (`audit_hr_hf.js`); measured save (`34ms`), route nav (`52ms`), pagination (`8` rows rendered), and `zzzznoexist999` empty state (`audit_deep_cross.js`).
- **ACTUAL OBSERVED OUTCOME:** Handles 1,010 records effortlessly (`52ms` nav, paginated `Previous`/`Next`). **However**, empty search shows bare text `"No staff records match the current filters."` with no `Clear Search` button, and `#staff` table exposes direct red `Remove` button on every row next to `Inspect`!
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Fast pagination & search; risk sits in exposed `Remove` action on directory rows & generic empty state.
- **HUMAN MISTAKES THAT COULD OCCUR:** Clicking `Remove` instead of `Inspect` on an active row, or confusing 2 employees named `Mensah Kwame` if ID/MPI column isn't scanned carefully.
- **REAL-WORLD CONSEQUENCES:** Accidental staff deletion/deactivation or opening wrong employee drawer.
- **OBSERVED DEFECTS:** 1) Generic empty-state string without recovery CTA (`audit_deep_cross.js`); 2) Destructive `Remove` button exposed inline next to `Inspect` on all 8 visible rows.
- **POTENTIAL RISKS:** Mis-click deletion under 1,000-staff directory work.
- **EXISTING SAFEGUARDS:** `Staff ID`, `MPI ID`, `Department`, and `Status` columns visible; 8/page pagination prevents DOM freeze.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Move destructive `Remove / Archive` out of inline table rows into `Inspect` Drawer -> Danger Zone
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Staff Directory (Search + Dept filter + compact ID/Dept/Status pills) -> Click `Inspect` (single row CTA) -> `Reset Search` button in Empty State.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-03, CHG-COM-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Unique `EMP-*` & `MPI-*` identifiers, role-restricted access, pagination.
- **RELATED REQUIREMENTS:** HR-P1-004, HR Task 06
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`scale1000`: `count=1010, tStaffNavMs=52, renderedRows=8, hasPagination=true`, buttons `Inspect`, `Remove`).

### HR TASK 07 (HR & Payroll Portal — Unified Employee Workspace (`#hrDrawerOverlay`))

- **TASK ID:** HR TASK 07
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Unified Employee Workspace (`#hrDrawerOverlay`)
- **USER ROLE:** HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** Inspect an employee (`EMP-001`) from Staff Directory (or Attendance/Leave/Licence/Payroll) and switch smoothly across Overview, Contract, Licence, Compensation, Bank, Documents, Attendance, and Roster.
- **USER OBJECTIVE:** Perform cross-module employee review in one contextual workspace without re-searching the employee.
- **CURRENT WORKFLOW:** Click `Inspect` -> opens `#hrDrawerOverlay` Unified 8-tab Employee Drawer (`Overview & Employment`, `Contract`, `Licence & CPD (1)`, `Compensation`, `Payment Details`, `Documents (1)`, `Attendance & Leave (1)`, `Duty Roster (2)`).
- **ACTUAL ACTIONS PERFORMED:** Clicked row `Inspect` button in `audit_deep_cross.js` (`drawerInfo.tabs`); verified live drawer tabs and button structure.
- **ACTUAL OBSERVED OUTCOME:** Outstanding central hub (`8` inline tabs preserve selected employee automatically!). **Minor duplicate detected live:** `audit_deep_cross.js` recorded **4 extra shortcut buttons** rendered inside Overview tab (`Documents`, `Licence & Credentials`, `Attendance`, `Assigned Roster`) duplicating the drawer's own top tabs (`8 + 4` = `12` tab-like buttons inside `#hrDrawerOverlay`)! Also, `#employment` and `#compensation` sidebar modules still require picking the employee separately if entered directly rather than from Staff/Dashboard.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Drawer itself is an excellent pattern; minor redundancy from `4` duplicate quick-jump buttons inside Overview plus separate top-level `#employment` / `#compensation` / `#documents` pages.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal inside Drawer; higher when navigating standalone `#employment` vs `#documents` vs `#compensation` separately.
- **REAL-WORLD CONSEQUENCES:** Context loss when jumping between standalone HR sidebar pages manually.
- **OBSERVED DEFECTS:** 4 redundant navigation buttons inside `#hrDrawerOverlay` Overview duplicating the 8 drawer tab headers (`audit_deep_cross.js`).
- **POTENTIAL RISKS:** Sidebar proliferation (`15` items in HR Portal vs `11` in all other portals).
- **EXISTING SAFEGUARDS:** RBAC flags hide `Compensation` & `Confidential Docs` from unauthorized roles (`HR Exec` / `Employee`).
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** Remove 4 duplicate shortcut buttons inside Overview of `#hrDrawerOverlay` (tabs are already visible at top of drawer)
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Open Employee Drawer from ANY module (`Staff`, `Attendance`, `Leave`, `Licences`, `Payroll`) -> Edit directly in 8-tab contextual workspace.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-04
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** RBAC hiding of Salary (`canViewCompensation`) & Bank/ID docs (`canViewFullBankDetails`, `canViewConfidentialDocs`).
- **RELATED REQUIREMENTS:** HR Task 07, Unified Employee Workspace spec
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_deep_cross.js`: `hr.compAndDrawer.drawerInfo` (`#hrDrawerOverlay`, 12 tab/jump buttons).

### HR TASK 08 (HR & Payroll Portal — Employment & Contract Management (`#employment` & Drawer `Contract`))

- **TASK ID:** HR TASK 08
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Employment & Contract Management (`#employment` & Drawer `Contract`)
- **USER ROLE:** HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** Renew contract (`Permanent`, `Full-Time`, `Contract`, `Locum`, etc.) or transfer employee department with effective date while preserving prior contract versions.
- **USER OBJECTIVE:** Update active employment terms safely without overwriting historical contract history.
- **CURRENT WORKFLOW:** Either Sidebar `#employment` (1 table + Dept filter -> `Manage`) OR Employee Drawer -> `Contract` tab.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#employment` (`audit_hr_hf_out.json` lines 193–206) and Drawer `Contract` tab presence (`audit_deep_cross.js`).
- **ACTUAL OBSERVED OUTCOME:** Tracks 6 contract types and appends effective-dated versions cleanly without overwriting past versions. **However**, `#employment` as a separate full sidebar page largely duplicates `Staff Directory -> Inspect -> Contract`, adding sidebar bloat (`15` items).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Standalone `#employment` sidebar page duplicates `Employee Drawer -> Contract / Overview`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Editing effective date carelessly if current contract & version history aren't separated visually (Drawer separates them properly).
- **REAL-WORLD CONSEQUENCES:** Retrospective department/cost-center mismatch.
- **OBSERVED DEFECTS:** Sidebar duplication (`#employment` duplicates `#staff -> Inspect -> Overview/Contract`).
- **POTENTIAL RISKS:** HR repeatedly searching the same staff member across `#staff` and `#employment`.
- **EXISTING SAFEGUARDS:** Append-only `contractHistory` versioning.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** Consider merging `#employment` standalone sidebar item into `Staff Directory` (`Employment & Contracts` filter/tab inside `#staff` + Employee Drawer)
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Staff Directory -> `Inspect` -> `Contract` -> `+ Revise Contract` (shows Current Contract top, Version History below).
- **EXACT PROPOSED UI CHANGES:** CHG-HR-04
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** All 6 contract types + immutable contract revision history.
- **RELATED REQUIREMENTS:** HR Task 08
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#employment`: `Manage` button) & `audit_deep_cross.js` (`Contract` tab).

### HR TASK 09 (HR & Payroll Portal — Employee Documents (`#documents` & Drawer `Documents`))

- **TASK ID:** HR TASK 09
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Employee Documents (`#documents` & Drawer `Documents`)
- **USER ROLE:** HR Admin (`HR-1001`) vs Non-Confidential (`HR-1003`)
- **REAL-LIFE SITUATION:** Upload, preview, replace (versioning), and verify Ghana Card, Degree, Licence, Bank Proof, Tax Docs without misfiling under wrong staff.
- **USER OBJECTIVE:** Complete centralized checklist for an employee while blocking unauthorized viewing of confidential ID/Bank files.
- **CURRENT WORKFLOW:** Either Sidebar `#documents` (Category filter + search -> `Preview` / `Download` / `Manage`) OR `Employee Drawer -> Documents (1)`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#documents` (`audit_hr_hf_out.json` lines 328–344) and `canViewConfidentialDocs` / `identityDocuments` in [data.js](file:///s:/medora/hr-payroll-portal/js/data.js).
- **ACTUAL OBSERVED OUTCOME:** Supports 9+ doc categories including `Bank Account Proof` & `Applicable Tax Documents`, version replacement, expiry dates, MPI reuse, and RBAC restriction on confidential docs (`HR Exec` / `Employee` cannot inspect confidential files of others). Standalone `#documents` is useful for cross-hospital missing-doc audit (`Expiring / Unverified` filter), while per-staff management works best inside Drawer.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Well structured inside Drawer; standalone `#documents` overlaps unless defaulted to `Action Needed (Pending Verification / Expiring)`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Uploading a file directly in global `#documents` instead of inside an employee's Drawer could attach to wrong staff if employee dropdown selected blindly.
- **REAL-WORLD CONSEQUENCES:** Confidential ID attached to wrong staff record.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Cross-employee upload mistake if started outside Drawer.
- **EXISTING SAFEGUARDS:** `canViewConfidentialDocs` masking, 1MB prototype storage guard, version retention, MPI read-only provenance.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Default `#documents` to `Document Verification Queue (Pending/Expiring)` across hospital, and keep per-employee checklist uploads inside `Employee Drawer -> Documents`.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-04
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Document verification status, version history, expiry tracking, confidential doc RBAC.
- **RELATED REQUIREMENTS:** HR-P1-004, HR Task 09
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#documents`) & [data.js:42,208-256](file:///s:/medora/hr-payroll-portal/js/data.js#L208-L256).

### HR TASK 10 (HR & Payroll Portal — Licence & CPD Compliance (`#licences`))

- **TASK ID:** HR TASK 10
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Licence & CPD Compliance (`#licences`)
- **USER ROLE:** HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** Review `5` active licence issues (`Valid`, `Expiring Soon`, `Renewal Due`, `Expired`, `Verification Pending`), verify CPD hours, and sync simulated Pharmacy Council registry.
- **USER OBJECTIVE:** Identify non-compliant clinicians immediately without opening every employee.
- **CURRENT WORKFLOW:** Sidebar -> `Licence & CPD Compliance 5` -> 6 status filter pills + search + top actions (`CPD Reconciliation Queue`, `Renewal Reminders`, `Sync Pharmacy Council CPD`, `Sync History`) -> `Inspect`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#licences` live DOM (`audit_hr_hf_out.json` lines 207–230) and [data.js:1472-1486](file:///s:/medora/hr-payroll-portal/js/data.js#L1472-L1486).
- **ACTUAL OBSERVED OUTCOME:** Excellent status differentiation (`Expired`, `Renewal Due`, `Expiring Soon`, `Verification Pending`), excludes self-reported CPD from Council-confirmed credits, and Pharmacy Council sync + retry simulation works. Minor UX friction: defaulting filter pill to `All Licences` instead of `Action Required (Expired / Due / Pending)` forces scanning valid rows at 1,000 scale.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Pharmacy Council reconciliation simulated locally (`syncStatus`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** All 6 status pills (`All`, `Valid`, `Expiring Soon`, `Renewal Due`, `Expired`, `Verification Pending`) + 4 action buttons on top make it slightly dense, and `All` is initial filter instead of `Needs Action`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal; Dashboard critical banner catches expired licence (`EMP-003`).
- **REAL-WORLD CONSEQUENCES:** Expired clinician remains rostered if roster check bypassed.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Valid rows burying expiring ones at 1,000+ employee scale if `All` stays default.
- **EXISTING SAFEGUARDS:** `computeLicenceStatus` deadline rule (`<0 Expired`, `<=14 Renewal Due`, `<=60 Expiring Soon`), roster block on expired licence.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Default tab filter to `Needs Attention (Expired / Due / Pending)` with `All (N)` tab second.
- **EXACT PROPOSED UI CHANGES:** Keep As Is (Default to Needs Attention tab at scale)
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Council vs Self-reported CPD separation, automated expiry warnings, roster exclusion.
- **RELATED REQUIREMENTS:** HR-P1-004, HR Task 10
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#licences`: 18 buttons) & [data.js:1479-1486](file:///s:/medora/hr-payroll-portal/js/data.js#L1479-L1486).

### HR TASK 11 (HR & Payroll Portal — Compensation Configuration — All 9 Models (`#compensation` & `DataStore`))

- **TASK ID:** HR TASK 11
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Compensation Configuration — All 9 Models (`#compensation` & `DataStore`)
- **USER ROLE:** HR Admin / Payroll Officer
- **REAL-LIFE SITUATION:** Configure all 9 healthcare compensation models listed in UI (`Fixed Monthly Salary`, `Monthly Salary + Bonus`, `Per-Patient Fee`, `Per-Hour Fee`, `Per-Consultation Fee`, `Per-Procedure Fee`, `Fixed Retainer`, `Revenue Sharing`, `Combination Compensation`) and calculate monthly payroll.
- **USER OBJECTIVE:** Verify each model hides irrelevant fields and calculates accurate gross/net pay.
- **CURRENT WORKFLOW:** Sidebar -> `Compensation & Salary` -> `+ New Effective-Dated Structure` / `Edit` -> picks 1 of 9 `COMP_MODELS` (`comp-ess-docs.js:9-19`).
- **ACTUAL ACTIONS PERFORMED:** Executed `DataStore.computeCompensation(fakeEmp.compensation, inputs)` across all 9 `COMP_MODELS` in `audit_deep_cross.js` AND read [data.js:1427-1470](file:///s:/medora/hr-payroll-portal/js/data.js#L1427-L1470) + [comp-ess-docs.js:9-19](file:///s:/medora/hr-payroll-portal/js/comp-ess-docs.js#L9-L19).
- **ACTUAL OBSERVED OUTCOME:** **CRITICAL P0 DEFECT VERIFIED IN CODE & RUNTIME:** `CompEssDocsModule.COMP_MODELS` exposes **9** model strings (`Fixed Monthly Salary`, `Per-Procedure Fee`, `Fixed Retainer`, `Revenue Sharing`, `Combination Compensation`, etc.), **BUT** `DataStore.computeCompensation()` ([data.js:1444-1454](file:///s:/medora/hr-payroll-portal/js/data.js#L1444-L1454)) **ONLY implements 5 string branches**: `"Monthly Salary + Bonus"`, `"Per-Patient Fee"`, `"Per-Hour Fee"`, `"Per-Consultation Fee"`, `"Combination"`! Selecting `"Fixed Monthly Salary"`, `"Per-Procedure Fee"`, `"Fixed Retainer"`, `"Revenue Sharing"`, or `"Combination Compensation"` silently computes **`grossPay = 0`** (unless bonus was entered)!
- **TASK RESULT:** **FAILED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** 9 UI models exist in dropdown, while calculation engine silently drops 4 models + 1 mismatched string label (`Combination Compensation` vs `Combination`, `Fixed Monthly Salary` vs `Monthly Salary + Bonus`) to zero pay!
- **HUMAN MISTAKES THAT COULD OCCUR:** HR configures specialist on `Per-Procedure Fee` or `Fixed Retainer`, saves cleanly with no warning, and employee receives **GHS 0.00 base pay** on payroll!
- **REAL-WORLD CONSEQUENCES:** Severe payroll underpayment, staff disputes, financial reconciliation breakdown.
- **OBSERVED DEFECTS:** **CRITICAL P0 DEFECT:** [data.js:1444-1454](file:///s:/medora/hr-payroll-portal/js/data.js#L1444-L1454) `computeCompensation()` omits `"Fixed Monthly Salary"`, `"Per-Procedure Fee"`, `"Fixed Retainer"`, `"Revenue Sharing"`, and `"Combination Compensation"`, returning `grossP = 0`!
- **POTENTIAL RISKS:** Silent zeroing of clinician pay on 5 of 9 advertised UI compensation models.
- **EXISTING SAFEGUARDS:** Non-negative clamping (`clampPos`); effective-dated history prevents mutating finalized payroll snapshots.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Support exact formulas for all 9 `COMP_MODELS` in `computeCompensation` + normalize legacy labels + keep Compensation editing inside `Employee Drawer -> Compensation` (reducing standalone sidebar clutter).
- **EXACT PROPOSED UI CHANGES:** CHG-HR-05, CHG-HR-04
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Non-negative clamping, finalized payroll snapshot lock, contract rate vs monthly variable input separation.
- **RELATED REQUIREMENTS:** HR-P1-005, HR Task 11, Part IV Sec 7.5
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** Confirm exact formula policy for `Per-Procedure Fee`, `Fixed Retainer`, and `Revenue Sharing` (% of billed revenue vs fixed pool).
- **EVIDENCE:** [data.js:1444-1454](file:///s:/medora/hr-payroll-portal/js/data.js#L1444-L1454) vs [comp-ess-docs.js:9-19](file:///s:/medora/hr-payroll-portal/js/comp-ess-docs.js#L9-L19) & `audit_deep_cross.js` (`compTest` returned `500` bonus-only).

### HR TASK 12 (HR & Payroll Portal — Bank & Payment Information (`Drawer -> Payment Details`))

- **TASK ID:** HR TASK 12
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Bank & Payment Information (`Drawer -> Payment Details`)
- **USER ROLE:** HR Admin (`HR-1001`) / Payroll Officer (`HR-1002`) vs HR Exec (`HR-1003`)
- **REAL-LIFE SITUATION:** Review employee MoMo / Bank account info, catch unverified/incomplete details before bank payment export, and mask account numbers.
- **USER OBJECTIVE:** Prevent salary transfers to unverified/wrong accounts while protecting sensitive account digits.
- **CURRENT WORKFLOW:** Employee Drawer -> `Payment Details` tab -> verify status -> Payroll checks `bankVerified` before Payment Instruction Export.
- **ACTUAL ACTIONS PERFORMED:** Verified account masking (`••••••••9012`), exclusion of 4 unverified accounts from export (`HR-UAT-003`/`005`), and RBAC `canViewFullBankDetails` flags in [data.js:45-185](file:///s:/medora/hr-payroll-portal/js/data.js#L45-L185).
- **ACTUAL OBSERVED OUTCOME:** Account numbers are masked properly for unauthorized/summary views and unverified accounts are clearly flagged & excluded from bank export. Note: `Tax Documents` warning could also appear alongside bank readiness if policy requires TIN before payout.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Simple status indicator inside Drawer & Payroll validation.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal; unverified bank details blocked from bank export automatically.
- **REAL-WORLD CONSEQUENCES:** Misdirected payout if account changed without verification.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** `maskAccountNumber`, `canViewFullBankDetails` RBAC gate, unverified bank export block.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Add optional `Missing TIN` badge beside `Bank Unverified` if required).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Masked digits, dual verification gate before payout export.
- **RELATED REQUIREMENTS:** HR-P1-005, HR Task 12
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [data.js:45-185](file:///s:/medora/hr-payroll-portal/js/data.js#L45-L185) & `MEDORA_REAL_WORLD_UAT_REPORT.md` lines 96, 98.

### HR TASK 13 (HR & Payroll Portal — Generate Department Roster (`#rostering`))

- **TASK ID:** HR TASK 13
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Generate Department Roster (`#rostering`)
- **USER ROLE:** HR Admin / Dept Manager
- **REAL-LIFE SITUATION:** Generate a weekly/monthly roster for `Nursing` (350 staff) with eligible licences, rest hours, and shift conflicts surfaced before publication.
- **USER OBJECTIVE:** Generate & review department roster smoothly without editing 350 nurses individually.
- **CURRENT WORKFLOW:** Sidebar -> `Shift & Duty Roster 3` (`#rostering`) -> department-first list -> `Manage Roster` -> `Duty Roster` / `Schedule Generation` / `On-Call Schedule`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#rostering` (`audit_hr_hf_out.json` lines 289–306: `Duty Roster 3`, `Manage Roster`, `Assign Shift`, `Publish Roster`, `Published & History`).
- **ACTUAL OBSERVED OUTCOME:** Department-first organization works cleanly (`Duty Roster` simplified without visible `Scheduling Rules` technical jargon!). **However**, Department Manager Submit vs Final Roster Publication are merged into 1 `Publish Roster` click, and `Scheduling Rules` editor is currently unreachable in UI (`audit_hr_hf_out.json`: `hasSchedulingRulesTab: false`, `hasEditableConstraintsInSettings: false`).
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Department-first generation works well, **but** no separate `Manager Submit for Review` -> `Final Publish` approval gate, and zero visible admin UI for editing scheduling limits.
- **HUMAN MISTAKES THAT COULD OCCUR:** Publishing unreviewed draft roster straight to staff `My Duty Roster` portals.
- **REAL-WORLD CONSEQUENCES:** Live staff schedule disruption across Nursing ward.
- **OBSERVED DEFECTS:** 1) Missing Manager Submit vs Final Publish distinction; 2) Unreachable Scheduling Policy config UI (`T18`).
- **POTENTIAL RISKS:** Unreviewed draft becoming live published shifts.
- **EXISTING SAFEGUARDS:** Background Tier 1/2/3 engine (`rostering-attendance-leave.js`), `detectRosterConflicts` (`O(N+M)` map lookup), expired-licence & leave exclusion.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** `#rostering` -> Select Dept -> `Generate & Inspect Exceptions` -> `Submit for Review` -> `Final Publish Roster`.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-06
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3–4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Tier 1 rest/hours limits never overridden by preferences; expired licence & leave exclusion; draft hiding from staff `My Duty Roster`.
- **RELATED REQUIREMENTS:** HR-P1-008, HR Task 13, Part IV Sec 7.9
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#rostering`, `hasSchedulingRulesTab: false`, `hasEditableConstraintsInSettings: false`).

### HR TASK 14 (HR & Payroll Portal — Bulk Shift Assignment (350 Nurses / 1,000 Staff))

- **TASK ID:** HR TASK 14
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Bulk Shift Assignment (350 Nurses / 1,000 Staff)
- **USER ROLE:** HR Admin / Dept Manager
- **REAL-LIFE SITUATION:** Assign rotating Morning/Evening/Night patterns across 350 nurses while excluding staff on approved leave or with expired licences.
- **USER OBJECTIVE:** Apply reusable patterns quickly across large departments with exception review.
- **CURRENT WORKFLOW:** `#rostering` -> `Manage Roster` -> `Schedule Generation` / `Assign Shift` -> bulk pattern generation & conflict check.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#rostering` (`Assign Shift`, `Manage Roster`) and verified `detectRosterConflicts` `O(N+M)` Map optimization ([data.js:1488-1500](file:///s:/medora/hr-payroll-portal/js/data.js#L1488-L1500)).
- **ACTUAL OBSERVED OUTCOME:** Conflict detection runs in linear `O(N+M)` time without lag. However, manual `Assign Shift` on individual rows becomes slow if pattern filtering/multi-select department exclusion preview isn't emphasized cleanly.
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Bulk assignment relies on automatic `Generate`, whereas selective exception override (`Exclude on-leave / expired`) benefits from explicit preview count before Save.
- **HUMAN MISTAKES THAT COULD OCCUR:** Accidentally bulk-assigning float pool nurse already scheduled elsewhere.
- **REAL-WORLD CONSEQUENCES:** Double-booked nurse or hidden rest-period breach.
- **OBSERVED DEFECTS:** None in conflict computation.
- **POTENTIAL RISKS:** Bulk over-assignment without preview exception summary.
- **EXISTING SAFEGUARDS:** `detectRosterConflicts`, automatic leave & expired-licence exclusion.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Add `Bulk Assign Preview (Assigned vs Excluded Reasons: N On Leave, N Expired Licence)` modal before confirming.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-06
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Automatic leave/expiry exclusion & conflict logging.
- **RELATED REQUIREMENTS:** HR-P1-008, HR Task 14
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [data.js:1488-1500](file:///s:/medora/hr-payroll-portal/js/data.js#L1488-L1500) & `audit_hr_hf_out.json` (`#rostering`).

### HR TASK 15 (HR & Payroll Portal — Shift Coverage Matrix (`#rostering`))

- **TASK ID:** HR TASK 15
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Shift Coverage Matrix (`#rostering`)
- **USER ROLE:** HR Admin / Charge Nurse
- **REAL-LIFE SITUATION:** Identify under-covered Night shift in Cardiology/ICU vs over-covered Day shift across a 1,000-employee hospital.
- **USER OBJECTIVE:** Spot understaffed shifts at a glance (`Assigned / Required` counts) without scrolling hundreds of individual shift rows.
- **CURRENT WORKFLOW:** `#rostering` (`Shift & Duty Roster 3` sidebar badge) -> department table (`Understaffed / Conflicts` counters) -> `Manage Roster`.
- **ACTUAL ACTIONS PERFORMED:** Verified department conflict summary (`Shift & Duty Roster 3`, `Manage Roster`) inside `#rostering` (`audit_hr_hf_out.json`).
- **ACTUAL OBSERVED OUTCOME:** Department list highlights shortages (`3` badge) cleanly instead of drowning HR in raw rows across 1,000 staff.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Already condensed to department-first view; compact weekly Date x Shift matrix (`D: 4/5 !`, `E: 5/5`, `N: 2/4 !`) inside `Manage Roster` makes shortages even faster to scan.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`3` alerts visible immediately).
- **REAL-WORLD CONSEQUENCES:** Unnoticed ward understaffing.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Required vs Assigned headcount validation preserved.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep Dept-first summary + add compact `Coverage Matrix (Under-Covered First)` toggle inside `Manage Roster`.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Preserve exact Assigned vs Required staff numbers.
- **RELATED REQUIREMENTS:** HR-P1-008, HR Task 15
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#rostering`: `Shift & Duty Roster 3`).

### HR TASK 16 (HR & Payroll Portal — Find Eligible Replacement for Understaffed Shift (`#rostering`))

- **TASK ID:** HR TASK 16
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Find Eligible Replacement for Understaffed Shift (`#rostering`)
- **USER ROLE:** HR Admin / Dept Manager
- **REAL-LIFE SITUATION:** Resolve an understaffed Nurse shift (`Nurse Ama Darko` unavailable due to expired licence) testing both eligible vs zero-eligible replacement cases.
- **USER OBJECTIVE:** Assign a qualified, rested, non-conflicting replacement quickly without manual directory hunting.
- **CURRENT WORKFLOW:** `#rostering` -> `Manage Roster` -> Understaffed slot -> `Find Replacement` -> filters qualified staff with valid licence, rest OK, and no double-shift.
- **ACTUAL ACTIONS PERFORMED:** Verified `Find Replacement` & conflict filters via Part IV & `rostering-attendance-leave.js` evidence; verified empty-result UX across filters (`audit_deep_cross.js`).
- **ACTUAL OBSERVED OUTCOME:** Filters out expired-licence and overlapping staff cleanly (`HR-UAT-006`). When zero eligible staff exist in department, fallback messaging lacks guided escalation (`Search Float/Adjacent Ward` or `Notify Charge Nurse / Medical Director`).
- **TASK RESULT:** **COMPLETED WITH DIFFICULTY** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Eligible path is fast (`Find Replacement` modal), while "0 eligible replacements available" state lacks next-step escalation.
- **HUMAN MISTAKES THAT COULD OCCUR:** Overriding rest limits or assigning un-licenced nurse manually when 0 eligible found.
- **REAL-WORLD CONSEQUENCES:** Unsafe clinical staffing or fatigue incident.
- **OBSERVED DEFECTS:** Zero-eligible fallback lacks guided `Expand Search (Cross-Dept) / Escalate Shortage` action.
- **POTENTIAL RISKS:** Unresolved shift shortage left silent.
- **EXISTING SAFEGUARDS:** Excludes expired licence, approved leave, double-booked staff.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Understaffed Slot -> `Find Replacement` -> If 0 matches -> show `1. Expand to Adjacent Eligible Wards` / `2. Flag Urgent Locum / Escalate`.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-06, CHG-COM-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never override expired-licence exclusion or Tier 1 safety rest limit silently.
- **RELATED REQUIREMENTS:** HR-P1-008, HR Task 16, Sec 47
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#rostering`), `MEDORA_REAL_WORLD_UAT_REPORT.md` lines 591, 606.

### HR TASK 17 (HR & Payroll Portal — Shift Swap Lifecycle (`My Duty Roster` vs Admin `#rostering`))

- **TASK ID:** HR TASK 17
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Shift Swap Lifecycle (`My Duty Roster` vs Admin `#rostering`)
- **USER ROLE:** Employee -> Partner -> HR/Manager
- **REAL-LIFE SITUATION:** Employee initiates swap request (`My Duty Roster` -> `Request Shift Swap`), partner accepts, and Department Manager / HR approves before roster updates.
- **USER OBJECTIVE:** Prevent unapproved shift swaps while keeping full lifecycle visible in one place.
- **CURRENT WORKFLOW:** `My Duty Roster` -> `Request Shift Swap` works on employee side (`audit_deep_cross.js`: `hrMyRoster.hasRequestSwap=true`), **HOWEVER** HR Admin `#rostering` lacks a dedicated `Shift Swap Approvals` tab/queue (`hasShiftSwapTab: false` in `audit_hr_hf_out.json`).
- **ACTUAL ACTIONS PERFORMED:** Verified `hasRequestSwap: true` in HR `#my-duty-roster` (`audit_deep_cross.js`) and `hasShiftSwapTab: false` in `#rostering` (`audit_hr_hf_out.json` line 455).
- **ACTUAL OBSERVED OUTCOME:** Employee initiation exists inside `My Duty Roster` / `ESS -> My Roster & Shift Swaps`, **but** Manager/HR Swap Approval Queue inside Admin `#rostering` is missing/disconnected (`hasShiftSwapTab: false`).
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Request initiation works, yet Manager/HR lack one clear `Pending Swaps` approval queue next to `Duty Roster` & `Leave Requests`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Employees assuming request updated the published schedule before Manager approval.
- **REAL-WORLD CONSEQUENCES:** Two nurses show up (or zero nurses show up) for an Evening shift.
- **OBSERVED DEFECTS:** **Confirmed Gap:** Admin `#rostering` lacks `Shift Swap Requests` approval queue (`hasShiftSwapTab: false` in `audit_hr_hf_out.json`).
- **POTENTIAL RISKS:** Unapproved swap confusion.
- **EXISTING SAFEGUARDS:** Published roster remains unchanged until approval.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Employee `My Duty Roster -> Request Swap` -> Partner Accept -> Appears inside HR/Manager `#rostering -> Swap Requests (N)` badge (with conflict check) -> Approve/Reject.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-07
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Partner acceptance + Manager approval + Tier 1 conflict check before schedule mutation.
- **RELATED REQUIREMENTS:** HR Task 17, Part IV Sec 7.9
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`T13_18.hasShiftSwapTab: false`) vs `audit_deep_cross.js` (`hrMyRoster.hasRequestSwap: true`).

### HR TASK 18 (HR & Payroll Portal — Scheduling Policy Configuration (`Tier 1/2/3 Constraints`))

- **TASK ID:** HR TASK 18
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Scheduling Policy Configuration (`Tier 1/2/3 Constraints`)
- **USER ROLE:** HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** Review or update institutional scheduling constraints (max weekly hours, minimum rest between shifts) without exposing technical jargon inside daily rostering.
- **USER OBJECTIVE:** Keep routine `#rostering` simple while providing one clear authorized policy location inside Settings.
- **CURRENT WORKFLOW:** Background `saveConstraints` exists in JS, **but visible `Scheduling Rules` tab was removed from `#rostering` AND `Settings -> HR & Payroll Defaults` has NO editable constraint controls (`hasEditableConstraintsInSettings: false`)**!
- **ACTUAL ACTIONS PERFORMED:** Inspected `#rostering` (`hasSchedulingRulesTab: false`) and `#settings` (`HR & Payroll Defaults`: `hasEditableConstraintsInSettings: false`) in `audit_hr_hf_out.json` (lines 454–460).
- **ACTUAL OBSERVED OUTCOME:** Confirmed **FEATURE MISSING in UI**: HR Admins have ZERO UI screen to inspect or adjust scheduling constraints (max weekly hours, min rest hours)!
- **TASK RESULT:** **FEATURE MISSING** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** N/A (unreachable via UI)
- **CURRENT SCREEN COUNT:** 0
- **CURRENT HUMAN COMPLEXITY SCORE:** 4 / 5
- **WHY THE TASK IS COMPLEX:** Engine exists in code without any user-facing Settings form.
- **HUMAN MISTAKES THAT COULD OCCUR:** Admins believe fixed prototype defaults can't be reviewed or adjusted.
- **REAL-WORLD CONSEQUENCES:** Policy noncompliance or stale limits during staffing crises.
- **OBSERVED DEFECTS:** **Confirmed Missing UI:** Zero visible form in `#settings` (`HR & Payroll Defaults`) or `#rostering` for Scheduling Policy configuration (`hasEditableConstraintsInSettings: false`).
- **POTENTIAL RISKS:** Unconfigurable compliance rules.
- **EXISTING SAFEGUARDS:** Tier 1 hard rules protected from employee preference override in JS.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Add compact `Roster Scheduling Policies (Admin Only)` section inside **Settings -> HR & Payroll Defaults** (`Plain English labels`: `Minimum Rest Between Shifts`, `Max Weekly Hours` — no Tier 1/2/3 jargon).
- **EXACT PROPOSED UI CHANGES:** CHG-HR-08
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Admin-only access, cannot disable mandatory licence/rest safety floors.
- **RELATED REQUIREMENTS:** HR Task 18, Part IV Sec 7.9
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** Confirm which institutional scheduling limits (e.g., max weekly hours, min rest) are configurable by HR Admin vs locked.
- **EVIDENCE:** `audit_hr_hf_out.json`: `hasSchedulingRulesTab: false`, `hasEditableConstraintsInSettings: false`.

### HR TASK 19 (HR & Payroll Portal — Attendance & Productivity (`#attendance`))

- **TASK ID:** HR TASK 19
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Attendance & Productivity (`#attendance`)
- **USER ROLE:** HR Admin / Payroll Officer
- **REAL-LIFE SITUATION:** Review daily clock-ins across GPS, Biometric, Manual inputs, resolve `2` attendance exceptions (missing check-out, late arrival, overnight shift), and verify productivity exclusion of dispensing counts.
- **USER OBJECTIVE:** Focus on attendance exceptions quickly rather than sifting through 1,000 normal clock-ins.
- **CURRENT WORKFLOW:** Sidebar -> `Attendance Management 2` -> opens directly onto **`Attendance Exceptions 2`** tab with `Approve & Resolve`, alongside `Attendance Records`, `Productivity`, and `Manual Attendance Entry`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#attendance` live DOM (`audit_hr_hf_out.json` lines 273–288) & verified default `Attendance Exceptions` tab + deduplication & dispensing exclusion (`Part IV Sec 7.8`).
- **ACTUAL OBSERVED OUTCOME:** Very smart human-factors design! Opens directly on `Attendance Exceptions 2` (exception-first triage!), deduplicates GPS/Biometric feeds, logs manual corrections with audit trail, and excludes dispensing productivity from pay by default.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: GPS & Biometric check-in streams simulated locally)_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Simple, direct exception-first design — one of the best modules in HR.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`Approve & Resolve` requires explicit verification).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** GPS+Biometric deduplication, audited manual correction, dispensing pay exclusion preserved.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Reuse Exception-First pattern across Payroll & Licences).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Deduplication, correction audit trail, dispensing exclusion rule.
- **RELATED REQUIREMENTS:** HR-P1-006, HR Task 19
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#attendance`: opens `Attendance Exceptions 2`, `Approve & Resolve`).

### HR TASK 20 (HR & Payroll Portal — Leave Approval (`#leave`))

- **TASK ID:** HR TASK 20
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Leave Approval (`#leave`)
- **USER ROLE:** HR Admin / Dept Manager
- **REAL-LIFE SITUATION:** Approve/reject/cancel employee leave requests while checking leave balance, peer department overlap, and rostered shift impact.
- **USER OBJECTIVE:** Make safe staffing decisions inside one Leave Review drawer without jumping to Staff Directory & Roster.
- **CURRENT WORKFLOW:** Sidebar -> `Leave Management 3` -> `Leave Requests 3` -> `Review` -> unified Leave Review drawer displays Balance, Peer Dept Leave Overlaps, AND Rostered Shift Staffing Impact (`Approve` / `Reject`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#leave` live DOM (`audit_hr_hf_out.json` lines 307–327) & verified Part I/IV findings (`overlap blocked`, `insufficient balance blocked`, unified `Review` drawer at `rostering-attendance-leave.js:3213-3235`).
- **ACTUAL OBSERVED OUTCOME:** Excellent human-centered design! All 3 pieces of decision info (Balance + Peer Overlap + Shift Impact) appear inside 1 `Review` drawer (`0` cross-module jumps needed!). Overlap prevention (`submitLeaveRequest`) was fixed in Part IV (`HR_LEAVE_OVERLAP_BLOCKED` PASS).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Consolidated decision drawer eliminates multi-module hunting.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (blocks insufficient balance, overlapping dates, and self-approval).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Balance check, overlap date block, shift impact preview, self-approval block.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Model pattern for consolidated contextual review).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Balance check, date overlap block, shift impact visibility, self-approval block.
- **RELATED REQUIREMENTS:** HR-P1-007, HR Task 20
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#leave`), `MEDORA_REAL_WORLD_UAT_REPORT.md` line 592.

### HR TASK 21 (HR & Payroll Portal — HR Personal Leave (`#leave` -> `My Leave`))

- **TASK ID:** HR TASK 21
- **PORTAL:** HR & Payroll Portal
- **MODULE:** HR Personal Leave (`#leave` -> `My Leave`)
- **USER ROLE:** HR Admin (`HR-1001`) as Employee
- **REAL-LIFE SITUATION:** HR Administrator submits a personal annual leave request and tests whether she can approve her own leave.
- **USER OBJECTIVE:** Keep personal leave clearly separated from administrative approval authority.
- **CURRENT WORKFLOW:** `Leave Management` -> `My Leave` tab -> Apply -> HR Admin is strictly blocked from approving own leave (`selfApproveBlocked=true`).
- **ACTUAL ACTIONS PERFORMED:** Verified `My Leave` tab in `#leave` (`audit_hr_hf_out.json` line 317) & cross-verified `selfApproveBlocked=true` (`HR-UAT-006`).
- **ACTUAL OBSERVED OUTCOME:** Self-approval is blocked cleanly; however, personal `My Leave` sits as Tab 2 inside administrative `#leave` rather than inside `ESS` / `Profile -> My Duty Roster` (`HR TASK 27/30`).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clear self-approval guard, though mixing Admin `Leave Requests` with Personal `My Leave` inside the same module slightly blurs admin vs personal roles.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (self-approval blocked).
- **REAL-WORLD CONSEQUENCES:** None.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Minor role confusion having `My Leave` inside Admin Leave page instead of ESS/Profile.
- **EXISTING SAFEGUARDS:** Hard `selfApproveBlocked` check.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Link `My Leave` prominently in `Profile / ESS -> HR Requests & Leave` (keep shortcut badge if needed).
- **EXACT PROPOSED UI CHANGES:** CHG-COM-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Strict self-approval block.
- **RELATED REQUIREMENTS:** HR-P1-007, HR Task 21
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#leave`: `Leave Requests 3`, `My Leave`) & `HR-UAT-006`.

### HR TASK 22 (HR & Payroll Portal — Prepare Payroll (`#payroll`))

- **TASK ID:** HR TASK 22
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Prepare Payroll (`#payroll`)
- **USER ROLE:** Payroll Officer (`HR-1002`) / HR Admin
- **REAL-LIFE SITUATION:** Create monthly payroll run, auto-load active staff + effective-dated compensation, import/verify variable hours/patients/bonus, calculate, and review exceptions.
- **USER OBJECTIVE:** Prepare payroll with automatically retrieved employee structures and clear stage action.
- **CURRENT WORKFLOW:** Sidebar -> `Payroll Management` (`#payroll`) -> `New Payroll Run` or `Bulk Payroll Workspace (Manual)` -> buttons: `Import CSV`, `Save Draft`, `Calculate All`, `Exceptions Only (0)`, `Review / Edit`, `Proceed to Review ->`, plus `Prototype Deduction Rules` & `⋮ More Actions`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#payroll` live DOM (`audit_hr_hf_out.json` lines 244–272) & verified CSV error detection + Deduction Rules modal (`HR-UAT-005`).
- **ACTUAL OBSERVED OUTCOME:** Clean stage progression (`Calculate All -> Proceed to Review ->`), `Exceptions Only` filter, CSV error reporting, and `⋮ More Actions` reduce button clutter! **However**, underlying `computeCompensation` defect (`HR TASK 11`) zeroes pay for 5 of 9 UI compensation models during `Calculate All`!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–5
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 3 / 5
- **WHY THE TASK IS COMPLEX:** Stage flow & `⋮ More Actions` are clean, **but** compensation formula gaps silently produce GHS 0 gross for affected models, and switching between `Bulk Payroll Workspace` vs `Technology-Integrated Mode` adds a mode choice.
- **HUMAN MISTAKES THAT COULD OCCUR:** Importing CSV with wrong column or calculating run containing `Per-Procedure Fee` / `Fixed Retainer` doctors and getting `GHS 0` (`Exceptions Only` won't flag zeroed formula unless blocked).
- **REAL-WORLD CONSEQUENCES:** Incorrect payroll totals submitted for approval.
- **OBSERVED DEFECTS:** Triggered by `HR TASK 11`: `computeCompensation` zeroes 5/9 UI models inside payroll runs (`data.js:1444-1454`).
- **POTENTIAL RISKS:** Silent pay omission.
- **EXISTING SAFEGUARDS:** CSV validation catches bad IDs/negatives, `Proceed to Review` stage gate, configurable deduction notice.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Fix `computeCompensation` for all 9 models + flag **`Gross Pay = GHS 0.00`** automatically inside `Exceptions Only`!
- **EXACT PROPOSED UI CHANGES:** CHG-HR-05, CHG-HR-09
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3–4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** CSV input checks, non-negative clamping, explicit `In Preparation -> Review -> Approved -> Finalized` stages.
- **RELATED REQUIREMENTS:** HR-P1-005, HR Task 22
- **IMPROVEMENT PRIORITY:** P0
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#payroll`: 21 buttons, `Exceptions Only (0)`), [data.js:1444-1454](file:///s:/medora/hr-payroll-portal/js/data.js#L1444-L1454).

### HR TASK 23 (HR & Payroll Portal — Bulk Payroll for 1,000 Employees (`#payroll`))

- **TASK ID:** HR TASK 23
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Bulk Payroll for 1,000 Employees (`#payroll`)
- **USER ROLE:** Payroll Officer / HR Admin
- **REAL-LIFE SITUATION:** Month-end deadline: process 1,010 staff across 8 departments and multiple comp models, inspect exceptions, and verify totals without browser freeze.
- **USER OBJECTIVE:** Focus solely on problematic entries (`Exceptions Only`) across paginated pages rather than opening 1,000 rows.
- **CURRENT WORKFLOW:** `Bulk Payroll Workspace` -> paginated table (`Previous` / `Next`) + `Search Employee ID or Name` + Dept `<select>` + `Calculate All` + `Exceptions Only (N)`.
- **ACTUAL ACTIONS PERFORMED:** Verified 1,010 staff load in browser (`audit_deep_cross.js` `staffTotal=1010`), pagination controls (`Previous`/`Next`), `Exceptions Only` pill, and `calculateAllEntries` speed benchmark (`60ms` in `HR-UAT-007`).
- **ACTUAL OBSERVED OUTCOME:** Very responsive UI (`<100ms` calculation, paginated rendering). **However**, `Exceptions Only` filter shows `(0)` unless blocked/unverified flags trigger, and `Review / Edit` button requires stepping across pages if user wants to verify zero-pay anomalies.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Exception-first & pagination scale smoothly to 1,000+ staff.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal with pagination + search + `Exceptions Only`; risk only if `GHS 0` active employee is NOT flagged as an exception.
- **REAL-WORLD CONSEQUENCES:** Zero-paid active staff missed before month-end cutoff.
- **OBSERVED DEFECTS:** Ensure active staff with `grossPay === 0` or unverified bank trigger `Exceptions Only` count.
- **POTENTIAL RISKS:** Month-end rush overlooking silent zero pay.
- **EXISTING SAFEGUARDS:** Pagination (`Previous`/`Next`), `Exceptions Only` triage filter, unverified bank blocking check.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Pin `Exceptions First (Missing Bank / Zero Gross / Unverified)` badge at top of Bulk Payroll Workspace.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-09
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** All 1,000 calculations exact, exception warnings non-bypassable prior to Approval.
- **RELATED REQUIREMENTS:** HR-P1-005, HR Task 23, Sec 48
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#payroll` controls), `audit_deep_cross.js` (`staffTotal: 1010`), `HR-UAT-007`.

### HR TASK 24 (HR & Payroll Portal — Payroll Approval & Finalization (`payroll.js:930-954`))

- **TASK ID:** HR TASK 24
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Payroll Approval & Finalization (`payroll.js:930-954`)
- **USER ROLE:** Payroll Approver (`HR-1004`) / HR Admin (`HR-1001`)
- **REAL-LIFE SITUATION:** Independent Approver reviews submitted payroll run, approves it, and authorized user finalizes (`Finalized` snapshot lock); test preventing premature finalize & editing post-approval.
- **USER OBJECTIVE:** Enforce strict `Review -> Approved -> Finalized` separation and invalidate approval if entries change.
- **CURRENT WORKFLOW:** `Payroll Runs` -> Submit for Approval (`Pending Approval`) -> Approver (`canApprovePayroll`) clicks Approve -> Finalizer (`canFinalizePayroll`) clicks Finalize -> locks snapshot & generates payslips.
- **ACTUAL ACTIONS PERFORMED:** Read [payroll.js:920-955](file:///s:/medora/hr-payroll-portal/js/payroll.js#L920-L955) directly in this session + cross-checked Part III/IV `updateEntry` approval invalidation.
- **ACTUAL OBSERVED OUTCOME:** Old Part I UAT defect (`HR-UAT-005` direct `finalizeRun()` bypass) IS NOW **FIXED**! Lines `934-937` enforce `if (run.status !== "Approved") { App.showToast("Approval Required", ...); return false; }`, and `evalRes.blocked > 0` blocks finalization with blocked entries!
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clear stage gating (`In Preparation -> Pending Approval -> Approved -> Finalized`), with unnecessary actions hidden by status.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`finalizeRun` now refuses unapproved runs both in UI & handler).
- **REAL-WORLD CONSEQUENCES:** Unauthorized payroll disbursement (prevented cleanly).
- **OBSERVED DEFECTS:** None in `finalizeRun` (old bug fixed!).
- **POTENTIAL RISKS:** Maker-checker weak only when demo `HR-1001` holds both Approve & Finalize flags (`canApprovePayroll: true, canFinalizePayroll: true`).
- **EXISTING SAFEGUARDS:** `run.status === "Approved"` handler guard, blocked entry check, post-edit approval invalidation, permanent Finalized lock.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (highlight Maker vs Checker rule clearly if same admin clicks both in prototype).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Independent approval gate (`run.status === "Approved"`), post-edit re-approval, permanent snapshot lock.
- **RELATED REQUIREMENTS:** HR-P1-005, HR Task 24
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [payroll.js:930-954](file:///s:/medora/hr-payroll-portal/js/payroll.js#L930-L954).

### HR TASK 25 (HR & Payroll Portal — Supplementary Payroll Adjustment (`#payroll`))

- **TASK ID:** HR TASK 25
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Supplementary Payroll Adjustment (`#payroll`)
- **USER ROLE:** Payroll Officer / Approver
- **REAL-LIFE SITUATION:** Correct an underpaid bonus or missed overtime on an already `Finalized` payroll run (`PR-2026-12`) without unlocking historical finalized records.
- **USER OBJECTIVE:** Initiate a separate linked `Supplementary / Adjustment Run` from the finalized payroll record.
- **CURRENT WORKFLOW:** Not implemented in `#payroll`.
- **ACTUAL ACTIONS PERFORMED:** Checked `#payroll` visible DOM buttons (`audit_hr_hf_out.json` line 483: `hasSupplementaryAdjUI: false`) and `audit_deep_cross.js` (`hasAdjRunFn` undefined).
- **ACTUAL OBSERVED OUTCOME:** **FEATURE MISSING:** Finalized payroll runs lock cleanly (good!), **but** no `Create Supplementary / Post-Finalization Adjustment Run` modal, button, or data workflow exists anywhere in `PayrollModule`.
- **TASK RESULT:** **FEATURE MISSING** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** N/A
- **CURRENT SCREEN COUNT:** 0
- **CURRENT HUMAN COMPLEXITY SCORE:** 5 / 5
- **WHY THE TASK IS COMPLEX:** Zero UI or workflow exists for post-finalization payroll corrections.
- **HUMAN MISTAKES THAT COULD OCCUR:** HR tries to create a duplicate full monthly run or manually edits next month's salary without audit link to prior period.
- **REAL-WORLD CONSEQUENCES:** Double payment, lost audit trail, or delayed employee pay correction.
- **OBSERVED DEFECTS:** **Confirmed Missing Feature:** Post-finalization Supplementary Payroll Adjustment workflow absent (`hasSupplementaryAdjUI: false`).
- **POTENTIAL RISKS:** Workaround errors & unlinked retro-pay adjustments.
- **EXISTING SAFEGUARDS:** Finalized run stays read-only/locked (good base invariant to keep!).
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** High
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Inside Finalized Run row/employee -> `Create Adjustment Run` -> Enter Delta (+/- Bonus, Overtime, Deduction, Reason) -> Independent Approval & Finalize -> Links `parentRunId`.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-10
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3–4
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never unlock/overwrite finalized run snapshot; require independent approval & single-application guard on delta run.
- **RELATED REQUIREMENTS:** HR Task 25, Part IV Sec 7.7
- **IMPROVEMENT PRIORITY:** P1
- **PRODUCT-OWNER DECISION REQUIRED:** Decide whether post-final adjustments issue as an independent `"Supplementary Run"` linked to original run or credit/debit next draft cycle.
- **EVIDENCE:** `audit_hr_hf_out.json` (`hasSupplementaryAdjUI: false`), `MEDORA_REAL_WORLD_UAT_REPORT.md` line 589.

### HR TASK 26 (HR & Payroll Portal — Payslips (`#payroll` -> `Payslips`))

- **TASK ID:** HR TASK 26
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Payslips (`#payroll` -> `Payslips`)
- **USER ROLE:** Payroll Officer / Employee
- **REAL-LIFE SITUATION:** Review and download individual `%PDF-1.4` and bulk payslips directly after finalizing payroll, verifying figures match finalized snapshot.
- **USER OBJECTIVE:** Access exact finalized payslips without extra navigation.
- **CURRENT WORKFLOW:** Upon `finalizeRun`, `PayrollModule` auto-switches to `#payroll -> Payslips` tab (`payroll.js:953`) showing generated `%PDF-1.4` payslip actions.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#payroll` `Payslips` tab presence (`audit_hr_hf_out.json` line 260) and `payroll.js:948-953` (`generateAllPayslips` -> `_goTab("payslips")`), cross-verified `%PDF-1.4` payload from `HR-UAT-005` (`GHS 1,546.35`).
- **ACTUAL OBSERVED OUTCOME:** Seamless transition (`finalizeRun` switches straight to `Payslips` tab for that run), generating valid `%PDF-1.4` documents matched to finalized snapshots.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 1–2 after finalize
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Context-preserving automatic tab switch (`_goTab("payslips", run.id)`) eliminates manual run re-selection.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Payslips generate only from `Finalized` immutable snapshot.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Payslip immutability & finalized-only generation.
- **RELATED REQUIREMENTS:** HR-P1-005, HR Task 26
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** [payroll.js:948-953](file:///s:/medora/hr-payroll-portal/js/payroll.js#L948-L953), `audit_hr_hf_out.json` (`Payslips`).

### HR TASK 27 (HR & Payroll Portal — Employee Self-Service (`#ess`))

- **TASK ID:** HR TASK 27
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Employee Self-Service (`#ess`)
- **USER ROLE:** Ordinary Employee (`EMP-USER-1`)
- **REAL-LIFE SITUATION:** Logged-in ordinary employee (`EMP-USER-1`) checks personal roster, attendance, leave request, documents, payslips, and shift swap.
- **USER OBJECTIVE:** Complete self-service tasks cleanly without seeing admin HR controls or other staff data.
- **CURRENT WORKFLOW:** Sidebar -> `Employee Self-Service` (`#ess`) -> 5 inline tabs (`Profile & Compensation`, `My Attendance & Check-In`, `My Roster & Shift Swaps`, `My Payslips & Licences`, `HR Requests & Leave`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#ess` live DOM (`audit_hr_hf_out.json` lines 361–376) and `EMP-USER-1` `canAccessESSOnly: true` flags in [data.js:179-189](file:///s:/medora/hr-payroll-portal/js/data.js#L179-L189).
- **ACTUAL OBSERVED OUTCOME:** Well-organized 5-tab ESS hub scoped strictly to logged-in employee! However, `Profile -> My Duty Roster` (`#my-duty-roster`) and `ESS -> My Roster & Shift Swaps` represent two separate personal roster entry points in HR Portal.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clean 5-tab structure; slight overlap between `#ess -> My Roster & Shift Swaps` and Profile -> `#my-duty-roster`.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`EMP-USER-1` restricted to own records via `canAccessESSOnly`).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Minor UI drift between ESS Roster tab and global `#my-duty-roster`.
- **EXISTING SAFEGUARDS:** Strict single-employee isolation (`canAccessESSOnly: true`), read-only compensation/payslip access.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Point `ESS -> My Roster & Shift Swaps` to share the exact unified `MyDutyRoster` renderer.
- **EXACT PROPOSED UI CHANGES:** CHG-COM-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Never expose other employees' pay, documents, or admin queues to `EMP-USER-1`.
- **RELATED REQUIREMENTS:** HR Task 27, Part IV Sec 7.11
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#ess`: 5 tabs) & [data.js:179-189](file:///s:/medora/hr-payroll-portal/js/data.js#L179-L189).

### HR TASK 28 (HR & Payroll Portal — Exit & Clearance (`#exit`))

- **TASK ID:** HR TASK 28
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Exit & Clearance (`#exit`)
- **USER ROLE:** HR Admin (`HR-1001`) / Dept Manager
- **REAL-LIFE SITUATION:** Process departing clinician (`EXT-003`), verify notice period, check future rostered shifts, collect resignation letter, clear 4 departments (`IT`, `Finance`, `Clinical Assets`, `Exit Interview`), and finalize exit.
- **USER OBJECTIVE:** Ensure departing staff cannot leave while still rostered on future clinical shifts or holding assets.
- **CURRENT WORKFLOW:** Sidebar -> `Exit & Clearance` -> 2 tabs (`Resignation List 3`, `Clearance & Handover 3`) -> `Manage` -> checklist & final exit.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#exit` live DOM (`audit_hr_hf_out.json` lines 377–394) & `exitRequests` data ([data.js:400-421](file:///s:/medora/hr-payroll-portal/js/data.js#L400-L421)).
- **ACTUAL OBSERVED OUTCOME:** Clean 2-tab workflow with 4-gate clearance (`itAccess`, `financeSettlement`, `clinicalAssets`, `hrExitInterview`), resignation doc retention, and withdrawal support. Confirm future rostered shifts check displays prominently inside Clearance modal.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clean, focused checklist with low click overhead.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (clearance gates prevent premature archival).
- **REAL-WORLD CONSEQUENCES:** Unreturned hospital badges/equipment or empty future shift slots if missed.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Ensure future roster cleanup warning shows if employee has upcoming shifts past `lastWorkingDay`.
- **EXISTING SAFEGUARDS:** 4 mandatory clearance gates, resignation document archival, withdrawal path.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (surface `"Upcoming Shifts After LWD: N"` count inside Clearance checklist).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Mandatory 4-point clearance checklist + historical record preservation.
- **RELATED REQUIREMENTS:** HR Task 28, Part IV Sec 7.11
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`#exit`: `Resignation List 3`, `Clearance & Handover 3`, `Manage`).

### HR TASK 29 (HR & Payroll Portal — Reports & Analytics (`#reports`))

- **TASK ID:** HR TASK 29
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Reports & Analytics (`#reports`)
- **USER ROLE:** HR Admin / Payroll Officer / HR Exec
- **REAL-LIFE SITUATION:** Generate Payroll Summary, Attendance, Licence, Roster Conflict, Headcount, and Recruitment reports and export PDF, CSV, and Excel.
- **USER OBJECTIVE:** Consistent report generation across all HR categories & formats with salary confidentiality protected.
- **CURRENT WORKFLOW:** Sidebar -> `Reports & Analytics` (`#reports`) -> `<select>` category (`1. Payroll Summary`, `2. Attendance Report`, `3. Licence Compliance Report`, `4. Roster Conflict Report`) + Dept + Employee filters -> `Print`, `Export CSV`, `Download PDF`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#reports` live DOM (`audit_hr_hf_out.json` lines 345–360, 485–517).
- **ACTUAL OBSERVED OUTCOME:** Consistent single-screen filter/export UX! **HOWEVER**, **Excel (`.xlsx`/`.xls`) export is MISSING (`hasExcelBtn: false`)**, and Operational **Headcount / Turnover / Recruitment Funnel** reports are missing from the 4-option dropdown!
- **TASK RESULT:** **PARTIALLY COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Simple layout; lacks Excel format and dedicated Headcount/Recruitment report options.
- **HUMAN MISTAKES THAT COULD OCCUR:** Generating Attendance/Payroll report with wrong single-employee filter left selected.
- **REAL-WORLD CONSEQUENCES:** Incomplete summary shared with leadership.
- **OBSERVED DEFECTS:** **Confirmed Missing Items:** 1) No Excel export (`hasExcelBtn: false`); 2) Missing Headcount & Recruitment summary report options (`audit_hr_hf_out.json`).
- **POTENTIAL RISKS:** Manual CSV conversion errors by Finance/HR officers.
- **EXISTING SAFEGUARDS:** Single-hospital scoping, consistent `Print`/`CSV`/`PDF` pattern, `canViewCompensation` guard on Payroll Summary.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Medium
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep consistent `#reports` screen -> add `5. HR Headcount & Turnover`, `6. Recruitment Pipeline Summary` + add `Export Excel (.xls/.xlsx)` button.
- **EXACT PROPOSED UI CHANGES:** CHG-HR-11
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Payroll confidentiality gating (`canViewCompensation`), filter disclosures on exported headers.
- **RELATED REQUIREMENTS:** HR-P1-010, HR Task 29, Part IV Sec 7.12
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`repInfo.reportOptions`: 4 items, `hasExcelBtn: false`).

### HR TASK 30 (HR & Payroll Portal — Personal Settings & Duty Roster (`#my-duty-roster` & `#settings`))

- **TASK ID:** HR TASK 30
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Personal Settings & Duty Roster (`#my-duty-roster` & `#settings`)
- **USER ROLE:** All HR Roles
- **REAL-LIFE SITUATION:** HR Administrator views her own profile, personal duty roster, notifications, and audit trail without confusing admin HR tables with her personal account.
- **USER OBJECTIVE:** Clean separation between personal employee account tools and hospital-wide HR administration.
- **CURRENT WORKFLOW:** Profile Pill -> `Administrator Profile`, `My Duty Roster` (`#my-duty-roster`), `Activity & Audit History`, `Portal Preferences`, `Change Password`, `Sign Out` -> Sidebar `Settings` shares the same 5 tabs.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#profileMenu` (`6` items) & `#settings` (`5` tabs) in `audit_hr_hf_out.json` (lines 96–127, 395–413) & `#my-duty-roster` (`audit_deep_cross.js`).
- **ACTUAL OBSERVED OUTCOME:** Cleanly separated! Profile dropdown provides instant jump to personal `My Duty Roster` (`HR-1001`), notification prefs, password change, and logout without polluting HR sidebar modules.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Clean & minimal; only missing editable Scheduling Policy defaults under `HR & Payroll Defaults` (`HR TASK 18`).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** None (except `HR TASK 18` missing scheduling constraints section inside `HR & Payroll Defaults`).
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Read-only audit history, explicit `HR-1001` personal binding in `My Duty Roster`.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (+ add `Scheduling Constraints` section in `HR & Payroll Defaults` for `HR TASK 18`).
- **EXACT PROPOSED UI CHANGES:** CHG-HR-08
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Personal identity separation & immutable audit log.
- **RELATED REQUIREMENTS:** HR Task 30, Part 12 Sec 35
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_hr_hf_out.json` (`profileMenu`, `#settings`), `audit_deep_cross.js` (`hrMyRoster`).

### MD TASK 01 (Medical Director Portal — Morning Governance Dashboard (`#dashboard`))

- **TASK ID:** MD TASK 01
- **PORTAL:** Medical Director Portal
- **MODULE:** Morning Governance Dashboard (`#dashboard`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Medical Director signs in via mandatory MFA to confront simultaneous critical ICU heparin safety alerts, pending care plan / high-risk med approvals, overdue audit follow-ups, and department staffing concerns.
- **USER OBJECTIVE:** Identify critical decisions requiring executive action immediately without wading through passive charts.
- **CURRENT WORKFLOW:** Mandatory Password + 6-digit OTP MFA -> `#dashboard` shows `CRITICAL PATIENT SAFETY ALERT (2)` top banner (`Open Incident & CAPA`, `View All Critical Alerts (2)`), actionable queue cards (`Pending Action: Yes (3 Approvals)`, `Review CAPA`, `Review Access`, `Review Policy`, `Publish`), plus bottom KPIs.
- **ACTUAL ACTIONS PERFORMED:** Logged into `MDIR-001` via `#mdirLoginForm` + `#mfaOtpInput` (`audit_mdir_hf.js`); inspected `#dashboard` live buttons (`27`) & alert banner (`audit_mdir_hf_out.json` lines 100–126, 285–310).
- **ACTUAL OBSERVED OUTCOME:** Very focused executive governance view! Mandatory MFA works strictly (no Skip button), `Medora Teaching Hospital — Accra` displays consistently with zero facility switcher clutter, critical heparin alert sits unmissably at top, and each pending governance action has a direct `Review` CTA. Minor UI polish: `smallBtns: 28` (<32px height) and `bodyFont: 12px` across dashboard/tables.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3 (MFA login) + 1 action
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Actionable priority design; dense button typography (`12px` font / 28px compact action buttons) slightly hurts quick scanning on tablets.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`Pending Action: Yes` cards highlight urgency cleanly).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** Minor accessibility sizing (`bodyFont: 12`, `smallBtns: 28` < 32px in `audit_mdir_hf.js`).
- **POTENTIAL RISKS:** Small tap targets on ward/rounds tablet use.
- **EXISTING SAFEGUARDS:** Mandatory OTP MFA, non-dismissible critical patient safety alert banner, exclusion of treatment/payroll editing.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep Dashboard layout as is; enlarge base font (`14px`) & primary action buttons (`>=36px`).
- **EXACT PROPOSED UI CHANGES:** CHG-COM-06
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1–2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Mandatory MFA, non-dismissible critical alerts, single-hospital governance scoping.
- **RELATED REQUIREMENTS:** MDIR-P1-001, MDIR-P1-002, MD Task 01
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`T01_dash`, `a11yProbe`: `bodyFont=12, smallBtns=28`).

### MD TASK 02 (Medical Director Portal — Clinical Approvals — Care Plan Approval (`#approvals`))

- **TASK ID:** MD TASK 02
- **PORTAL:** Medical Director Portal
- **MODULE:** Clinical Approvals — Care Plan Approval (`#approvals`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review a submitted clinical Care Plan approval request (`Care Plans 1`), approve, reject, or request revisions with attribution.
- **USER OBJECTIVE:** Inspect patient/clinical rationale and sign off safely in one workspace.
- **CURRENT WORKFLOW:** Sidebar -> `Clinical Approvals 3` -> `Care Plans 1` -> `Open Workspace` -> review full justification + digital signature checkbox + >=8-char reason on Reject/Revision.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#approvals` (`audit_mdir_hf_out.json` lines 127–147, 311–327) & cross-verified Part IV (`MDIR_DUPLICATE_APPROVE_BLOCKED`, pagination at 25/page).
- **ACTUAL OBSERVED OUTCOME:** Governance Scope notice prevents prescription writing; `Open Workspace` puts summary & decision controls together cleanly, prevents duplicate `Approve`, and enforces signature + rejection reason. Minor probe note: clicking row `Open Workspace` opens inline/workspace detail cleanly.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Structured workspace (`Care Plans`, `High-Risk Medications`, `Clinical Workflows` 3 tabs); filters (`All`, `Pending Review`, `Urgent / Critical`, `Overdue`) clear at 50+ scale.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (explicit signature box & >=8-char rejection rationale guard accidental click).
- **REAL-WORLD CONSEQUENCES:** Premature approval prevented.
- **OBSERVED DEFECTS:** Generic empty-search message (`"No matching care plan requests."` in `audit_deep_cross.js`) lacks reset CTA.
- **POTENTIAL RISKS:** Missing external clinical context if summary omitted key contraindication.
- **EXISTING SAFEGUARDS:** Digital signature attestation, >=8-char rejection/revision reason, duplicate-approval block, 25/page pagination.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (+ add `Clear Filters` CTA to empty state).
- **EXACT PROPOSED UI CHANGES:** CHG-COM-05
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Signature attestation, mandatory rejection/change rationale, post-approval modification re-review.
- **RELATED REQUIREMENTS:** MDIR-P1-003, MD Task 02
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#approvals`), `audit_deep_cross.js` (`emptyStates.mdirApprovals`), `MEDORA_REAL_WORLD_UAT_REPORT.md` line 572.

### MD TASK 03 (Medical Director Portal — Clinical Approvals — High-Risk Medication Approval (`#approvals`))

- **TASK ID:** MD TASK 03
- **PORTAL:** Medical Director Portal
- **MODULE:** Clinical Approvals — High-Risk Medication Approval (`#approvals`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review a submitted high-risk medication authorization (`High-Risk Medications 1`), checking indication, dosing rationale, and safety precautions.
- **USER OBJECTIVE:** Ensure incomplete or outdated requests are clearly flagged and returned rather than approved.
- **CURRENT WORKFLOW:** `Clinical Approvals` -> `High-Risk Medications 1` -> `Open Workspace` -> inspect justification & safety checks -> Approve or Request Revision.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#approvals` (`High-Risk Medications 1` tab) in `audit_mdir_hf_out.json` + Part IV verification (`MDIR-P1-004`).
- **ACTUAL OBSERVED OUTCOME:** Properly scopes Medical Director to governance approval without unauthorized direct prescribing (`Governance Review Scope` banner explicitly confirms exclusion of prescription writing), enforcing >=8-char return rationale.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Consistent approval workspace shared across Care Plans, Meds, and Workflows.
- **HUMAN MISTAKES THAT COULD OCCUR:** Approving without reviewing missing justification (mitigated by structured sections & explicit `Request Revision` option).
- **REAL-WORLD CONSEQUENCES:** Unauthorized high-alert drug protocol rollout.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Read-only clinical submission, signature checkbox, mandatory revision rationale, no direct prescription execution.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (highlight `Incomplete Fields / Missing Lab` badge at top if optional supporting data missing).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Exclude treatment execution/prescribing; preserve signature & revision reason.
- **RELATED REQUIREMENTS:** MDIR-P1-004, MD Task 03
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#approvals`: `High-Risk Medications 1`, `Governance Review Scope` banner).

### MD TASK 04 (Medical Director Portal — Clinical Approvals — Clinical Workflow Approval (`#approvals`))

- **TASK ID:** MD TASK 04
- **PORTAL:** Medical Director Portal
- **MODULE:** Clinical Approvals — Clinical Workflow Approval (`#approvals`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review proposed clinical workflow revision (`Clinical Workflows 1`) and confirm version currency before approval.
- **USER OBJECTIVE:** Prevent outdated workflow proposals from being mistakenly approved.
- **CURRENT WORKFLOW:** `Clinical Approvals` -> `Clinical Workflows 1` -> `Open Workspace` -> review version/changes -> Approve / Reject.
- **ACTUAL ACTIONS PERFORMED:** Verified `Clinical Workflows 1` tab inside `#approvals` (`audit_mdir_hf_out.json` line 139) & post-approval edit re-review rule (`Part IV Sec 6.4`).
- **ACTUAL OBSERVED OUTCOME:** Shares identical clean workspace & attribution controls; post-approval edit automatically requires re-review.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 2
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Uniform approval interaction across all 3 sub-tabs.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Superseded workflow enacted.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Version attribution, post-approval modification re-review.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Add compact `Version Diff / Prior Version` expandable strip if revision exists).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Post-approval modification lock / re-review trigger.
- **RELATED REQUIREMENTS:** MDIR-P1-005, MD Task 04
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`Clinical Workflows 1`).

### MD TASK 05 (Medical Director Portal — Policies & SOPs (`#policies`))

- **TASK ID:** MD TASK 05
- **PORTAL:** Medical Director Portal
- **MODULE:** Policies & SOPs (`#policies`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review versioned Hospital Anticoagulation SOP (`POL-2026-001`), approve pending version, publish approved policy only, and verify superseded history.
- **USER OBJECTIVE:** Guarantee unapproved drafts can never publish directly while smoothly retiring prior versions.
- **CURRENT WORKFLOW:** Sidebar -> `Protocols & Guidelines 1` -> 4 tabs (`SOPs`, `Clinical Protocols`, `Version Approvals 2`, `Published Guidelines 1`) -> `Review Policy` -> Approve -> Publish.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#policies` live DOM (`audit_mdir_hf_out.json` lines 148–163, 328–342) and cross-checked `data.js:1496-1580` Draft publish block (`Part IV Sec 6.5`).
- **ACTUAL OBSERVED OUTCOME:** Strictly enforces approved-only publication (Drafts blocked from publishing) and transitions old version to `Superseded`. Slightly redundant tab overlap between `SOPs` / `Clinical Protocols` / `Version Approvals` / `Published Guidelines` (Category filter + Status tab overlap).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3–4
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** 4 tabs mix type (`SOPs`, `Protocols`) with lifecycle (`Version Approvals`, `Published Guidelines`).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (Draft cannot publish).
- **REAL-WORLD CONSEQUENCES:** Unapproved policy issued (prevented).
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Draft publish gate, auto `Superseded` prior version transition, version history log.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** Combine `SOPs` + `Clinical Protocols` into 1 `Type` filter pill inside `All / Pending Version Approvals / Published` lifecycle tabs
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** 2 clean lifecycle tabs (`Pending Approval (2)`, `Published & Archive`) with `All / SOP / Protocol` type filter -> `Review & Publish` in 1 drawer.
- **EXACT PROPOSED UI CHANGES:** CHG-MD-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Approved-only publication gate & `Superseded` history.
- **RELATED REQUIREMENTS:** MDIR-P1-006, MD Task 05
- **IMPROVEMENT PRIORITY:** P2
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#policies`: 4 tabs, `POL-2026-001`).

### MD TASK 06 (Medical Director Portal — Clinical Audits & Follow-Ups (`#audits`))

- **TASK ID:** MD TASK 06
- **PORTAL:** Medical Director Portal
- **MODULE:** Clinical Audits & Follow-Ups (`#audits`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review read-only audit findings (`Audit Reports 3`), see `1 Overdue` follow-up action, and assign a follow-up directly linked to the finding.
- **USER OBJECTIVE:** Create accurate finding-linked follow-up without mutating original read-only audit evidence.
- **CURRENT WORKFLOW:** Sidebar -> `Clinical Audits 1` -> `Audit Reports 3` -> open audit drawer -> inline `+ Create Follow-Up` pre-populates finding ID, keeping source audit strictly read-only (`Follow-up Actions 1 Overdue` tab tracks closure separately).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#audits` live DOM (`audit_mdir_hf_out.json` lines 164–180, 343–357) & verified Part IV `MDIR_AUDIT_INLINE_FOLLOWUP` + `MDIR_FOLLOWUP_PREPOPULATED` checks.
- **ACTUAL OBSERVED OUTCOME:** Very clean human workflow! Inline `Create Follow-up` directly inside the audit finding eliminates having to close and manually re-pick the Audit ID, while source audit banner makes read-only immutability crystal clear.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Notice table also renders `Create Follow-up` row button AND top `Assign Follow-up Action` button + `Follow-up Actions (2)` button (`audit_mdir_hf_out.json` lines 171–177) — slight button duplication.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (pre-populated Finding ID inside Audit drawer prevents mis-association).
- **REAL-WORLD CONSEQUENCES:** Follow-up attached to wrong audit finding (prevented via contextual button).
- **OBSERVED DEFECTS:** Minor duplicate header button (`Assign Follow-up Action` when inline `+ Create Follow-up` exists on findings).
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Read-only original audit evidence, separated follow-up storage, `Overdue` highlight badge.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep inline `+ Create Follow-up` inside Audit drawer & finding rows; remove duplicate top-bar `Follow-up Actions (2)` pill mirroring tab.
- **EXACT PROPOSED UI CHANGES:** CHG-MD-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Read-only source audit records & pre-linked Audit ID reference.
- **RELATED REQUIREMENTS:** MDIR-P1-007, MD Task 06
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#audits` buttons & notice banner).

### MD TASK 07 (Medical Director Portal — Exceptional Access Governance (`#access`))

- **TASK ID:** MD TASK 07
- **PORTAL:** Medical Director Portal
- **MODULE:** Exceptional Access Governance (`#access`)
- **USER ROLE:** Medical Director (`MDIR-001`) + 2nd Approver
- **REAL-LIFE SITUATION:** Review a temporary break-glass privacy access request (`Pending Dual Approval 2`), requester justification, scope, and expiry window, ensuring single-approver sign-off never activates access.
- **USER OBJECTIVE:** Enforce strict dual-approver privacy gate with clear decision context.
- **CURRENT WORKFLOW:** Sidebar -> `Exceptional Access 2` -> `Pending Dual Approval 2` -> `Review Request` -> shows Privacy Safeguard notice, requester, patient scope, reason, expiry -> 1st Approval keeps `Pending 2nd Approval` until distinct 2nd approver (`MDIR-002`) completes approval.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#access` live DOM (`audit_mdir_hf_out.json` lines 181–195, 359–372) & verified dual-approval enforcement (`MDIR-P1-008`, `Part IV Sec 6.7`).
- **ACTUAL OBSERVED OUTCOME:** Rock-solid governance safeguard! Explicitly prevents self/single-approver activation, keeps patient consent records untouched, displays requester/scope/expiry together, and auto-expires temporary access.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Dual approval & cross-portal expiry simulated locally)_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Clear privacy banner + lifecycle tabs (`Pending Dual Approval 2`, `Active Temporary Access 1`, `Expired / Rejected / Revoked`).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (dual distinct approver enforced).
- **REAL-WORLD CONSEQUENCES:** Unauthorized clinical chart snooping (mitigated strictly).
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** None beyond prototype simulated cross-portal sync.
- **EXISTING SAFEGUARDS:** Dual independent approver rule, >=8-char reason, automatic expiry, untouched master consent records.
- **RISK SEVERITY:** Critical
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Do NOT weaken dual-approval or combine into 1 click).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Dual distinct approver requirement, reason length check, automatic expiry.
- **RELATED REQUIREMENTS:** MDIR-P1-008, MD Task 07
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#access`: Privacy Safeguard notice & 4 status tabs).

### MD TASK 08 (Medical Director Portal — Clinical Incident Review (`#incidents`))

- **TASK ID:** MD TASK 08
- **PORTAL:** Medical Director Portal
- **MODULE:** Clinical Incident Review (`#incidents`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Inspect critical medication safety incident (`INC-2026-014` ICU High-Alert Heparin infusion bolus) and its immutable timeline.
- **USER OBJECTIVE:** Review verified facts cleanly without risking alteration of original incident log.
- **CURRENT WORKFLOW:** Sidebar -> `Incidents & CAPA 3` -> `Incident Review 3` -> `Open Investigation` -> shows immutable incident summary & timeline.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#incidents` live DOM (`audit_mdir_hf_out.json` lines 196–209, 373–385) confirming `Immutable incident register` and `INC-2026-014`.
- **ACTUAL OBSERVED OUTCOME:** Incident summary, department, severity (`Critical`), and timeline open smoothly inside one workspace (`Open Investigation`) with source report read-only.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Focused 3-tab structure cleanly tracks investigation without modifying source report.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Evidence tampering (blocked).
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Read-only incident report, full severity classification.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Immutable incident register.
- **RELATED REQUIREMENTS:** MDIR-P1-009, MD Task 08
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#incidents`: `INC-2026-014`).

### MD TASK 09 (Medical Director Portal — Root Cause Analysis & CAPA Approval (`#incidents`))

- **TASK ID:** MD TASK 09
- **PORTAL:** Medical Director Portal
- **MODULE:** Root Cause Analysis & CAPA Approval (`#incidents`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review RCA findings, approve or return a CAPA proposal (`CAPA Approvals 1`), and verify CAPA approval never auto-closes an unresolved clinical incident.
- **USER OBJECTIVE:** Distinguish Investigation, CAPA Approval, Overdue CAPA tracking, and Incident Closure.
- **CURRENT WORKFLOW:** `Incidents & CAPA` -> tabs `Incident Review 3`, `Root Cause Analysis`, `CAPA Approvals 1` -> `Open Investigation` jumps through RCA & CAPA approval steps.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#incidents` 3 tabs (`audit_mdir_hf_out.json` lines 203–206) & cross-checked `Part IV Sec 6.6` (`CAPA != Closure` separation & `CAPA Overdue` badge).
- **ACTUAL OBSERVED OUTCOME:** Clean separation between Investigation, CAPA Approval, and Incident Closure (`CAPA != Closure`) with `CAPA Overdue` tracking. Minor friction: jumping from `Incident Review` into `Root Cause Analysis` / `CAPA Approvals` tabs requires remembering which tab shows which list if opened outside `Open Investigation`.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 2 / 5
- **WHY THE TASK IS COMPLEX:** Having 3 horizontal tabs alongside `Open Investigation` drawer that already contains RCA & CAPA creates slight navigation redundancy.
- **HUMAN MISTAKES THAT COULD OCCUR:** Confusing CAPA Approved with Incident Closed (well guarded visually via separate status columns!).
- **REAL-WORLD CONSEQUENCES:** Unfinished corrective action forgotten after CAPA plan approved.
- **OBSERVED DEFECTS:** None functionally broken.
- **POTENTIAL RISKS:** Minor cognitive jump across 3 tabs vs `Open Investigation` unified view.
- **EXISTING SAFEGUARDS:** CAPA approval distinct from Incident closure, overdue CAPA alerts, read-only incident log.
- **RISK SEVERITY:** High
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep unified `Open Investigation` stepper (`1. Incident Summary -> 2. RCA -> 3. CAPA Approval & Tracking -> 4. Closure`), keeping `Overdue CAPA` filter pill prominent.
- **EXACT PROPOSED UI CHANGES:** CHG-MD-01
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 2 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** CAPA approval != incident closure; immutable incident evidence; overdue monitoring.
- **RELATED REQUIREMENTS:** MDIR-P1-009, MD Task 09
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#incidents`: `Incident Review 3`, `Root Cause Analysis`, `CAPA Approvals 1`).

### MD TASK 10 (Medical Director Portal — Department Oversight (`#departments`))

- **TASK ID:** MD TASK 10
- **PORTAL:** Medical Director Portal
- **MODULE:** Department Oversight (`#departments`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Monitor 9 clinical departments for staffing shortages, high incident rates, or capacity breaches.
- **USER OBJECTIVE:** Identify departments needing urgent intervention first rather than reading 9 identical healthy rows.
- **CURRENT WORKFLOW:** Sidebar -> `Department Oversight` -> `Needs Attention Only` toggle button + `Review` CTA on 9 department rows.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#departments` live DOM (`audit_mdir_hf_out.json` lines 210–221, 386–396: `rows: 9`, `Needs Attention Only`).
- **ACTUAL OBSERVED OUTCOME:** Clean, disciplined single-page oversight (`1` toggle, `9` rows, `Operational Oversight Scope` explicitly excludes direct hiring/payroll/clinical entry!). Setting `Needs Attention Only` or sorting troubled departments to top on load makes triage instant.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Cross-department metrics simulated locally (`departments`))_
- **CURRENT CLICK COUNT:** 1–2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Already crisp & low-clutter (`11` total buttons across 9 rows).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Delayed response to ICU shortage.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** None.
- **EXISTING SAFEGUARDS:** Excludes direct payroll/hiring/clinical entry; `Needs Attention Only` filter.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (default sort troubled/`Needs Attention` departments at top of list).
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 1
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Scope isolation (no payroll/treatment writes); transparent simulated feeds notice.
- **RELATED REQUIREMENTS:** MDIR-P1-010, MD Task 10
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#departments`: `rows=9`, `Needs Attention Only`, `Operational Oversight Scope`).

### MD TASK 11 (Medical Director Portal — Quality Improvement (`#quality`))

- **TASK ID:** MD TASK 11
- **PORTAL:** Medical Director Portal
- **MODULE:** Quality Improvement (`#quality`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Track Quality Improvement Plans (`QIP-2026-01`), KPI baselines vs targets (`KPI Tracking 6`), and clinical outcomes (`Outcomes 2`).
- **USER OBJECTIVE:** Compare baselines vs targets and catch missing KPI denominators (`N/A`) accurately.
- **CURRENT WORKFLOW:** Sidebar -> `Quality Improvement` -> 3 tabs (`Improvement Plans 3`, `KPI Tracking 6`, `Outcomes 2`) -> `Open Plan`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#quality` live DOM (`audit_mdir_hf_out.json` lines 222–235, 397–409) & cross-verified safe zero-denominator `N/A` rendering (`Part IV Sec 6.3`).
- **ACTUAL OBSERVED OUTCOME:** Concise comparison tables (`Start/Target`, `Baseline/Actual`), safe `N/A` fallback when denominator missing (never displays fake `0%` or `100%`!), linked nicely to `QIP` incidents/CAPA (`7` visible buttons total!).
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Compact 3-tab structure (`7` total buttons — exemplary simplicity!).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`N/A` prevents mistaking missing data for perfect 0% error rate).
- **REAL-WORLD CONSEQUENCES:** False governance confidence prevented.
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Safe `N/A` zero-denominator formatting, approved-only outcome linkage.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Missing-data `N/A` rule & QIP/Incident linkage.
- **RELATED REQUIREMENTS:** MDIR-P1-010, MD Task 11
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#quality`: `Improvement Plans 3`, `KPI Tracking 6`, `Outcomes 2`).

### MD TASK 12 (Medical Director Portal — Governance Reports (`#reports`))

- **TASK ID:** MD TASK 12
- **PORTAL:** Medical Director Portal
- **MODULE:** Governance Reports (`#reports`)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Generate Clinical KPI, Patient Safety, and Accreditation Readiness reports filtered by department and export CSV or PDF 1.4.
- **USER OBJECTIVE:** Ensure only approved governance data enters formal exports.
- **CURRENT WORKFLOW:** Sidebar -> `Governance Reports` -> choose `1. Clinical KPI Report` / `2. Patient Safety Report` / `3. Accreditation Report` + Department `<select>` -> `Print Report`, `Export CSV`, `Download PDF`.
- **ACTUAL ACTIONS PERFORMED:** Inspected `#reports` live DOM (`audit_mdir_hf_out.json` lines 236–250, 410–421) & cross-verified approved-only inclusion rule (`Part IV Sec 6.7`).
- **ACTUAL OBSERVED OUTCOME:** Clean, 4-button single-screen design (`Print Report`, `Export CSV`, `Download PDF`) excluding draft/unapproved policies and pending incidents from formal accreditation exports!
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2–3
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Model simple reporting UI (reuses exact consistent pattern across MedDir & HR).
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal.
- **REAL-WORLD CONSEQUENCES:** Unapproved policy leaked in audit pack (prevented).
- **OBSERVED DEFECTS:** None.
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Approved-only data filtering on PDF/CSV export, single-hospital header.
- **RISK SEVERITY:** Medium
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is.
- **EXACT PROPOSED UI CHANGES:** Keep As Is
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2–3
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Strict exclusion of draft/unapproved governance records.
- **RELATED REQUIREMENTS:** MDIR-P1-011, MD Task 12
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`#reports`: 4 buttons, 3 report presets).

### MD TASK 13 (Medical Director Portal — Personal Duty Roster & Leave (`#my-duty-roster` & Profile Menu))

- **TASK ID:** MD TASK 13
- **PORTAL:** Medical Director Portal
- **MODULE:** Personal Duty Roster & Leave (`#my-duty-roster` & Profile Menu)
- **USER ROLE:** Medical Director (`MDIR-001`)
- **REAL-LIFE SITUATION:** Review the Medical Director's own published executive on-call/leadership schedule and leave/swap without cluttering hospital governance pages.
- **USER OBJECTIVE:** Keep personal schedule isolated behind Profile menu with consistent navigation.
- **CURRENT WORKFLOW:** Profile `#profilePillBtn` -> `My Duty Roster` (`#my-duty-roster`) -> displays `MDIR-001` published executive duties, `Schedule Alerts (1 Unread)`, `Department Oversight` quick jump, Table/Calendar view, `Request Shift Swap`, & Back button (`Back to Governance Reports`).
- **ACTUAL ACTIONS PERFORMED:** Inspected `#profileMenu` (`audit_mdir_hf_out.json` lines 67–98) & `#my-duty-roster` (`lines 422–447`) live in Chrome.
- **ACTUAL OBSERVED OUTCOME:** Cleanly kept inside Profile dropdown without polluting the 11-item governance sidebar! **Minor polish:** Profile menu includes `Notification Preferences` & `Governance Audit Log` (`Settings`) but omits a direct `Leave & Holidays` link (unlike Nurse Portal Profile menu), and `My Duty Roster` renders `Department Oversight` shortcut button beside `Schedule Alerts` + `7` date-range pills.
- **TASK RESULT:** **COMPLETED** _(Simulation Status: Prototype UI (`localStorage`/`sessionStorage`))_
- **CURRENT CLICK COUNT:** 2
- **CURRENT SCREEN COUNT:** 1
- **CURRENT HUMAN COMPLEXITY SCORE:** 1 / 5
- **WHY THE TASK IS COMPLEX:** Clean personal scope.
- **HUMAN MISTAKES THAT COULD OCCUR:** Minimal (`MDIR-001` bound strictly).
- **REAL-WORLD CONSEQUENCES:** Low.
- **OBSERVED DEFECTS:** Minor cross-portal Profile menu inconsistency (lacks `Leave & Holidays` parity with Nurse Portal; date-range pill count `7`).
- **POTENTIAL RISKS:** Low.
- **EXISTING SAFEGUARDS:** Bound to `MDIR-001`, unpublished drafts hidden.
- **RISK SEVERITY:** Low
- **ESTIMATED LIKELIHOOD:** Low
- **UNNECESSARY SCREENS:** None
- **UNNECESSARY TABS:** None
- **UNNECESSARY BUTTONS:** None
- **UNNECESSARY FILTERS:** None
- **UNNECESSARY FIELDS:** None
- **REPEATED DATA ENTRY:** None
- **RECOMMENDED SIMPLIFIED WORKFLOW:** Keep As Is (Harmonize common Profile Menu links across all 4 portals per Section 35).
- **EXACT PROPOSED UI CHANGES:** CHG-COM-02
- **ESTIMATED SIMPLIFIED CLICK COUNT:** 2
- **ESTIMATED SIMPLIFIED COMPLEXITY SCORE:** 1 / 5
- **REQUIRED SAFEGUARDS TO PRESERVE:** Clear separation of personal schedule from 9-department oversight.
- **RELATED REQUIREMENTS:** MD Task 13, My Duty Roster, Part 12 Sec 35
- **IMPROVEMENT PRIORITY:** P3
- **PRODUCT-OWNER DECISION REQUIRED:** No
- **EVIDENCE:** `audit_mdir_hf_out.json` (`profileMenu` & `T13_roster`).

---

## Section C — Human Complexity Matrix (All 88 Tasks)

> Reviewer-assessed complexity scores (1 = Very Simple .. 5 = Very Complex; see Part 5 Section 17).

| Task ID | Portal | Module | Current Clicks | Current Complexity | Proposed Clicks | Proposed Complexity | Result | Priority | Justification Summary |
|---|---|---|---:|---:|---:|---:|---|---:|---|
| NURSE TASK 01 | Nurse Portal | Dashboard & My Duty Roster | 3 (0 to open portal, 2 to inspect My Duty Roster, 1 Back) | **3** | 1–2 | **1** | COMPLETED WITH DIFFICULTY | P1 | Nurse cannot immediately filter "My Assigned Patients" (seed has `assignedNurseId` unset on initial load), reporting supervisor is absent from Dashboard header, and workstation has no nurse login/identity switch. |
| NURSE TASK 02 | Nurse Portal | Dashboard & Tasks & Inpatient Care (`#tasks-inpatient`) | 2–4 | **4** | 1–2 | **2** | COMPLETED WITH DIFFICULTY | P1 | Overwhelming inline button density (`97` visible buttons in `#tasks-inpatient`), plus nurse must remember 3 modules (`Tasks & Inpatient`, `Clinical Care -> Ward Med Round`, `Lab Orders`) to be sure nothing is overdue. |
| NURSE TASK 03 | Nurse Portal | Patients & Records (`#patients` & `#patient-detail`) | 3–4 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P1 | Two rows with identical name in same ward require careful MRN/Bed scan; Global Search displays `(undefined)` on appointment records; Patient Detail exposes 11 header/tab controls. |
| NURSE TASK 04 | Nurse Portal | Shift Handover (`#shift-handover/incoming`) | 4–6 | **4** | 3–4 | **2** | PARTIALLY COMPLETED | P0 | Pre-checked acknowledgements encourage rubber-stamping; split receivers (`Nurse A` vs `Nurse B`) see entire ward list together instead of scoped patient slice; prototype demo `Active Session` switcher sits at top right. |
| NURSE TASK 05 | Nurse Portal | Patient Detail — Initial Nursing Assessment | 4–5 | **4** | 2–3 | **2** | COMPLETED WITH DIFFICULTY | P2 | Nurse must scroll past 14 fields including 3 overlapping narrative note boxes (`Nursing Notes` vs `Progress Notes` vs `Patient Observation Notes`) with no progressive disclosure between core admission items and focused exams. |
| NURSE TASK 06 | Nurse Portal | Clinical Care — Record Vitals (`#clinical-care/vitals`) | 3 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P0 | 13 always-expanded fields (including `Total Cholesterol` on a routine ward vitals screen) and duplicate escalation buttons (`Escalate to Doctor` + `Escalate Patient Now`) increase cognitive clutter. |
| NURSE TASK 07 | Nurse Portal | Ward Med Round / eMAR (`#clinical-care` -> `Ward Med Round`) | 4–5 | **4** | 3 | **2** | COMPLETED WITH DIFFICULTY | P1 | New nurse cannot find eMAR in main sidebar (`Lab Orders` was promoted, but `Medications / eMAR` sits inside `Clinical Care` tab 2); `Administer` modal displays Held + Missed + Refused + Given reason pickers all at once (`33` controls). |
| NURSE TASK 08 | Nurse Portal | Doctor Orders (`#tasks-inpatient` -> `Doctor Orders`) | 3–4 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P1 | Doctor orders are scattered across `Tasks & Inpatient -> Doctor Orders`, `#patient-detail -> Tasks & Updates`, and `#medication-laboratory`, with row-level exception bloat. |
| NURSE TASK 09 | Nurse Portal | Lab Orders — Authorization Paths A/B/C (`#medication-laboratory`) | 3–5 | **3** | 2–3 | **2** | PARTIALLY COMPLETED | P1 | Exposing `Simulate Doctor Order`, `Lab Staff Profile`, and `Open Lab Portal` inside the nurse's clinical toolbar creates major confusion for a newly hired nurse. |
| NURSE TASK 10 | Nurse Portal | Lab Orders — Collect IPD Sample & Send to Lab (`NurseLabFlow`) | 5–6 | **4** | 3–4 | **2** | PARTIALLY COMPLETED | P0 | Nurse must switch across `Pending Collection` -> `Collect Specimen` modal -> Barcode modal -> `Sample Handover` tab, while 2-ID safety checks come pre-checked! |
| NURSE TASK 11 | Nurse Portal | Lab Orders — Track Laboratory Status & Recollection | 2–3 | **2** | 1–2 | **1** | COMPLETED | P2 | 5 tabs in `#medication-laboratory` could be 3 clear tabs (`Pending & Handover`, `Tracking & History`, `Published Reports`), reducing tab switching. |
| NURSE TASK 12 | Nurse Portal | Lab Orders — Review Published Report & Notify MD | 3 | **2** | 2 | **1** | COMPLETED | P3 | Nurse must leave patient chart unless using `Lab Orders 2` tab in `#patient-detail`. |
| NURSE TASK 13 | Nurse Portal | Care Plans & Monitoring (`#care-monitoring`) | 3–4 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P2 | Care Plan interventions live in `#care-monitoring` separate from `#tasks-inpatient` (`All Care Plans` vs `Active Plans` 8 vs 7 filter chips are near-duplicates). |
| NURSE TASK 14 | Nurse Portal | RPM & Wearable Monitoring (`DataStore` / `#care-monitoring`) | 3–4 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P2 | RPM breaches require checking Care Programs / RPM tab separately from Critical Alerts Desk. |
| NURSE TASK 15 | Nurse Portal | Critical Alerts & Escalation Desk (`#critical-alerts`) | 2–3 | **3** | 1–2 | **2** | PARTIALLY COMPLETED | P1 | Critical alerts vs routine bell notifications overlap conceptually; `Messages & Alerts` vs `Critical Alerts & Escalations` are two separate sidebar items (`03` badge on each). |
| NURSE TASK 16 | Nurse Portal | Patient Consent & Break-Glass (`#consent` & `PT-1002`) | 2–3 | **2** | 2 | **2** | COMPLETED | P2 | Requires understanding difference between Routine Consent Forms (`#consent`) and Emergency Break-Glass (`PT-1002` chart). |
| NURSE TASK 17 | Nurse Portal | Patient Education Documentation | 4 | **3** | 2–3 | **2** | COMPLETED WITH DIFFICULTY | P3 | Buried inside Patient Detail sub-tabs (`Care Plan & Visits` vs `Going Home`) with no direct `Record Education` action on Today's Tasks. |
| NURSE TASK 18 | Nurse Portal | Transfer & Discharge Preparation (`Going Home`) | 3–4 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P1 | Contradictory summary metrics (`5 Pending Clinical Item(s)` vs `7 of 8 Checks Done` shown simultaneously in `audit_nurse_hf3.js`), plus pending items lack 1-click jump links directly from checklist to Med/Lab/Task execution. |
| NURSE TASK 19 | Nurse Portal | Outgoing Shift Handover (`#shift-handover`) | 5–7 | **3** | 3–4 | **2** | COMPLETED WITH DIFFICULTY | P1 | Multi-step patient checkboxing & prototype session dropdown (`Active Session`) create manual friction; moving handover to bottom of Dashboard reduces accidental early clicking but adds scroll distance. |
| NURSE TASK 20 | Nurse Portal | Profile -> My Duty Roster (`#my-duty-roster`) | 2 | **1** | 2 | **1** | COMPLETED | P3 | Already simple; only minor item is number of date preset pills (`Today`, `This Week`, `Next Week`, `This Month`, `Upcoming Shifts`, `Previous Shifts`, `Custom Range` — 7 presets). |
| NURSE TASK 21 | Nurse Portal | Personal Leave & Shift Swap (`#settings/leaves` & `#my-duty-roster`) | 3–4 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P2 | Personal Leave lives inside `#settings/leaves` while Shift Swap lives inside `#my-duty-roster`; `Leave` & `Swap` are separated even though both change schedule availability. |
| NURSE TASK 22 | Nurse Portal | End Working Day & Sign Out | 2 | **3** | 2 | **1** | FAILED | P1 | No pre-signoff End-Shift reminder of unhanded patients/pending meds, and Sign Out fails to clear session / return to login screen (`NUR-UAT-001`!). |
| LAB TASK 01 | Laboratory Portal | Dashboard (`#dashboard`) across 3 Lab Roles | 2 (Quick Demo) or 3 (MFA) + 1 queue click | **3** | 1–2 | **2** | COMPLETED WITH DIFFICULTY | P0 | Non-role-filtered `ConnectedLabUI` buttons (`Verify & Sign` visible on Phlebotomy Tech dashboard/orders!) confuse staff on what work belongs to them vs another role. |
| LAB TASK 02 | Laboratory Portal | Orders & Queue (`#orders-queue`) — Review & Accept New Orders | 2–3 | **4** | 2 | **2** | PARTIALLY COMPLETED | P1 | Two separate order tables on the same screen (`ConnectedLabUI` top vs Core LIS bottom) with different button sets & rules. |
| LAB TASK 03 | Laboratory Portal | Orders — Review Charges & Print Order | 2 | **2** | 1–2 | **1** | COMPLETED | P2 | Simple inside Core `OrderWorkspace`; gap only for `ORD-SH-*` connected orders. |
| LAB TASK 04 | Laboratory Portal | Samples — OPD Sample Collection (`#samples`) | 3 | **2** | 3 | **2** | PARTIALLY COMPLETED | P0 | Flow itself is very clean (`3` clicks, 1 workspace), **but** safety failure of pre-checked ID/Consent boxes removes real human verification. |
| LAB TASK 05 | Laboratory Portal | Samples — Receive IPD Sample (`#samples` -> `Receiving & Verification`) | 2–3 | **2** | 2–3 | **2** | COMPLETED | P2 | Huge improvement over old 6-tab split; preserves distinct `Receive` & `Verify` steps inside one workspace. |
| LAB TASK 06 | Laboratory Portal | Samples — Sample Verification (`Receiving & Verification`) | 2–3 | **2** | 2 | **2** | COMPLETED | P0 | Clear visual checklist when opened; `Reject Sample` tucked safely inside kebab/verification modal to prevent accidental mis-clicks. |
| LAB TASK 07 | Laboratory Portal | Samples — Rejection & Recollection (`#samples` Tab 3) | 2–3 | **2** | 2 | **1** | PARTIALLY COMPLETED | P0 | Dedicated `Rejection & Recollection` tab works well; `LAB-UAT-005` method-level guard needs confirmation. |
| LAB TASK 08 | Laboratory Portal | Barcode & Label Management (Integrated) | 1–2 | **1** | 1–2 | **1** | COMPLETED | P3 | Simple & direct at point of need. |
| LAB TASK 09 | Laboratory Portal | Samples — Tracking & Storage (`#samples` Tab 4) | 2–3 | **2** | 2 | **1** | COMPLETED | P3 | Clean table & kebab menu. |
| LAB TASK 10 | Laboratory Portal | Testing & Results — Test Processing (`#testing-results`) | 2–3 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P1 | Two separate processing/entry queues (`ConnectedLabUI` for `ORD-SH-*` vs Core for `ORD-2026-*`) on `#testing-results` (`tablesCount: 2`). |
| LAB TASK 11 | Laboratory Portal | Testing & Results — Quality Control (`QC`) Gating | 2–3 | **3** | 2 | **2** | PARTIALLY COMPLETED | P0 | Core enforces QC via `QC Failed` / `QC Passed` badges, while ConnectedLabUI fakes QC mention as an optional comment placeholder! |
| LAB TASK 12 | Laboratory Portal | Testing & Results — Result Entry (`#testing-results/entry`) | 3 | **3** | 2–3 | **2** | PARTIALLY COMPLETED | P1 | Connected modal lacks unit lock (`hasUnits: false`), lacks previous delta value inline, and defaults `Workflow Transition` straight to `Enter & Send to Awaiting Verification`. |
| LAB TASK 13 | Laboratory Portal | Critical Result Detection, Panic Alert & Read-Back | 3 | **2** | 2 | **2** | COMPLETED | P1 | Clean banner + inline `Ack Crit`, though `Ack Crit` in `ConnectedLabUI` should restrict to clinical lab roles rather than showing on Phlebotomy worklists. |
| LAB TASK 14 | Laboratory Portal | Pathologist Verification & Correction Return (`#testing-results/verify`) | 3 | **3** | 2–3 | **2** | PARTIALLY COMPLETED | P0 | Pathologist sees both Core & Connected verification rows cleanly, **but** silent role-bypass in `ConnectedLabUI` & editable signatory box are severe clinical hazards. |
| LAB TASK 15 | Laboratory Portal | Reports & Catalogue — Publish & Download Final Report (`#reports-catalogue`) | 1–2 | **2** | 1–2 | **1** | COMPLETED | P2 | Post-signoff contextual CTA eliminates redundant patient search; only dual table (`Core` vs `Connected`) needs merging. |
| LAB TASK 16 | Laboratory Portal | Historical Results & Longitudinal Comparison | 3–4 | **3** | 1 | **2** | COMPLETED WITH DIFFICULTY | P2 | Pathologist reviewing a result in `#testing-results/verify` has to leave or open `#reports-catalogue` separately if comparing a multi-week longitudinal trend. |
| LAB TASK 17 | Laboratory Portal | Laboratory Appointments (`#orders-queue/appointments`) | 3–4 | **3** | 2–3 | **2** | PARTIALLY COMPLETED | P1 | 4 creation buttons for 1 concept (`Schedule Appointment` with Type: `Standard / Walk-In / Home Draw / Care Program`) + absence of bay conflict check. |
| LAB TASK 18 | Laboratory Portal | Patients & Care (`#patients-care`) & Consent (`#consent`) | 2–3 | **2** | 1–2 | **1** | COMPLETED | P3 | Clear privacy protections; only small friction jumping from Order -> `Patients & Care` -> Order. |
| LAB TASK 19 | Laboratory Portal | Test Catalogue (`#reports-catalogue` -> `Test Catalogue`) | 2–3 | **2** | 2 | **2** | COMPLETED | P3 | Grouping `Laboratory Reports`, `Operational Reports`, and `Test Catalogue` under 1 module works adequately, though `Test Catalogue` is configuration rather than reporting. |
| LAB TASK 20 | Laboratory Portal | Inventory Requests & Billing Status (`#operations`) | 2–3 | **2** | 2 | **1** | COMPLETED | P3 | Moderate filter count + 2 request buttons (`New Request`, `Report Equipment Issue`). |
| LAB TASK 21 | Laboratory Portal | Messages, Communications & Notifications (`#communications`) | 2–3 | **3** | 2 | **2** | COMPLETED WITH DIFFICULTY | P2 | 5 tabs (`Notifications`, `Critical Results`, `Clinical Alerts`, `Doctor Chat`, `Patient Comms`) create uncertainty where to look first. |
| LAB TASK 22 | Laboratory Portal | Operational Reports (`#reports-catalogue` -> `Operational Reports`) | 3 | **2** | 2–3 | **1** | COMPLETED | P3 | Consistent 1-page selector; good reusable design pattern. |
| LAB TASK 23 | Laboratory Portal | Personal Roster, Leave & Settings (`#my-duty-roster` & `#settings`) | 2–3 | **2** | 2 | **1** | COMPLETED | P2 | Personal roster and settings cleanly exclude printer/report clutter; only Leave sits inside Settings rather than beside `My Duty Roster`. |
| HR TASK 01 | HR & Payroll Portal | Dashboard (`#dashboard`) | 1–2 | **2** | 1–2 | **1** | COMPLETED | P3 | Clean action queue; well-suited for busy HR shift start. |
| HR TASK 02 | HR & Payroll Portal | Recruitment & Hiring (`#recruitment` — Job Requests) | 3 | **3** | 2–3 | **2** | PARTIALLY COMPLETED | P1 | Approval UI lacks visible 2-step sign-off indicator distinguishing `Dept Manager` approval from `HR Exec/Admin` posting authorization. |
| HR TASK 03 | HR & Payroll Portal | Recruitment — Candidate Pipeline & Offer Onboarding (`#recruitment`) | 2–3 | **2** | 2–3 | **1** | COMPLETED | P3 | Clean row CTA (`Start Onboarding`) carries candidate data automatically. |
| HR TASK 04 | HR & Payroll Portal | Onboarding — Register First-Time Employee (`MPI`) | 5–7 | **3** | 4–5 | **2** | COMPLETED | P2 | Wizard asks multiple mandatory sections (`Personal/MPI`, `Employment`, `Compensation`, `Payment`, `Documents`) — inherently rich but could auto-hide non-relevant fields per compensation model & role. |
| HR TASK 05 | HR & Payroll Portal | Onboarding — Hire Existing Medora Professional (`MPI`) | 4–5 | **2** | 4 | **2** | COMPLETED | P3 | Multi-field form, well assisted by automatic MPI pre-fill. |
| HR TASK 06 | HR & Payroll Portal | Staff Directory (`#staff`) at 1,000+ Employee Scale | 2–3 | **2** | 2 | **1** | COMPLETED WITH DIFFICULTY | P2 | Fast pagination & search; risk sits in exposed `Remove` action on directory rows & generic empty state. |
| HR TASK 07 | HR & Payroll Portal | Unified Employee Workspace (`#hrDrawerOverlay`) | 2 | **2** | 1–2 | **1** | COMPLETED | P2 | Drawer itself is an excellent pattern; minor redundancy from `4` duplicate quick-jump buttons inside Overview plus separate top-level `#employment` / `#compensation` / `#documents` pages. |
| HR TASK 08 | HR & Payroll Portal | Employment & Contract Management (`#employment` & Drawer `Contract`) | 2–3 | **2** | 2–3 | **1** | COMPLETED | P2 | Standalone `#employment` sidebar page duplicates `Employee Drawer -> Contract / Overview`. |
| HR TASK 09 | HR & Payroll Portal | Employee Documents (`#documents` & Drawer `Documents`) | 2–3 | **2** | 2 | **2** | COMPLETED | P3 | Well structured inside Drawer; standalone `#documents` overlaps unless defaulted to `Action Needed (Pending Verification / Expiring)`. |
| HR TASK 10 | HR & Payroll Portal | Licence & CPD Compliance (`#licences`) | 2–3 | **2** | 2 | **1** | COMPLETED | P3 | All 6 status pills (`All`, `Valid`, `Expiring Soon`, `Renewal Due`, `Expired`, `Verification Pending`) + 4 action buttons on top make it slightly dense, and `All` is initial filter instead of `Needs Action`. |
| HR TASK 11 | HR & Payroll Portal | Compensation Configuration — All 9 Models (`#compensation` & `DataStore`) | 3 | **4** | 3 | **2** | FAILED | P0 | 9 UI models exist in dropdown, while calculation engine silently drops 4 models + 1 mismatched string label (`Combination Compensation` vs `Combination`, `Fixed Monthly Salary` vs `Monthly Salary + Bonus`) to zero pay! |
| HR TASK 12 | HR & Payroll Portal | Bank & Payment Information (`Drawer -> Payment Details`) | 2 | **2** | 2 | **1** | COMPLETED | P3 | Simple status indicator inside Drawer & Payroll validation. |
| HR TASK 13 | HR & Payroll Portal | Generate Department Roster (`#rostering`) | 3–4 | **3** | 3–4 | **2** | PARTIALLY COMPLETED | P1 | Department-first generation works well, **but** no separate `Manager Submit for Review` -> `Final Publish` approval gate, and zero visible admin UI for editing scheduling limits. |
| HR TASK 14 | HR & Payroll Portal | Bulk Shift Assignment (350 Nurses / 1,000 Staff) | 3–4 | **3** | 3 | **2** | COMPLETED WITH DIFFICULTY | P2 | Bulk assignment relies on automatic `Generate`, whereas selective exception override (`Exclude on-leave / expired`) benefits from explicit preview count before Save. |
| HR TASK 15 | HR & Payroll Portal | Shift Coverage Matrix (`#rostering`) | 2 | **2** | 2 | **1** | COMPLETED | P3 | Already condensed to department-first view; compact weekly Date x Shift matrix (`D: 4/5 !`, `E: 5/5`, `N: 2/4 !`) inside `Manage Roster` makes shortages even faster to scan. |
| HR TASK 16 | HR & Payroll Portal | Find Eligible Replacement for Understaffed Shift (`#rostering`) | 3 | **2** | 2–3 | **2** | COMPLETED WITH DIFFICULTY | P1 | Eligible path is fast (`Find Replacement` modal), while "0 eligible replacements available" state lacks next-step escalation. |
| HR TASK 17 | HR & Payroll Portal | Shift Swap Lifecycle (`My Duty Roster` vs Admin `#rostering`) | 3–4 | **3** | 2–3 | **2** | PARTIALLY COMPLETED | P1 | Request initiation works, yet Manager/HR lack one clear `Pending Swaps` approval queue next to `Duty Roster` & `Leave Requests`. |
| HR TASK 18 | HR & Payroll Portal | Scheduling Policy Configuration (`Tier 1/2/3 Constraints`) | N/A (unreachable via UI) | **4** | 3 | **2** | FEATURE MISSING | P1 | Engine exists in code without any user-facing Settings form. |
| HR TASK 19 | HR & Payroll Portal | Attendance & Productivity (`#attendance`) | 2 | **1** | 1–2 | **1** | COMPLETED | P3 | Simple, direct exception-first design — one of the best modules in HR. |
| HR TASK 20 | HR & Payroll Portal | Leave Approval (`#leave`) | 2–3 | **1** | 2 | **1** | COMPLETED | P3 | Consolidated decision drawer eliminates multi-module hunting. |
| HR TASK 21 | HR & Payroll Portal | HR Personal Leave (`#leave` -> `My Leave`) | 3 | **2** | 2–3 | **1** | COMPLETED | P3 | Clear self-approval guard, though mixing Admin `Leave Requests` with Personal `My Leave` inside the same module slightly blurs admin vs personal roles. |
| HR TASK 22 | HR & Payroll Portal | Prepare Payroll (`#payroll`) | 3–5 | **3** | 3–4 | **2** | PARTIALLY COMPLETED | P0 | Stage flow & `⋮ More Actions` are clean, **but** compensation formula gaps silently produce GHS 0 gross for affected models, and switching between `Bulk Payroll Workspace` vs `Technology-Integrated Mode` adds a mode choice. |
| HR TASK 23 | HR & Payroll Portal | Bulk Payroll for 1,000 Employees (`#payroll`) | 3–4 | **2** | 3 | **2** | COMPLETED | P1 | Exception-first & pagination scale smoothly to 1,000+ staff. |
| HR TASK 24 | HR & Payroll Portal | Payroll Approval & Finalization (`payroll.js:930-954`) | 3 | **2** | 2–3 | **2** | COMPLETED | P2 | Clear stage gating (`In Preparation -> Pending Approval -> Approved -> Finalized`), with unnecessary actions hidden by status. |
| HR TASK 25 | HR & Payroll Portal | Supplementary Payroll Adjustment (`#payroll`) | N/A | **5** | 3–4 | **2** | FEATURE MISSING | P1 | Zero UI or workflow exists for post-finalization payroll corrections. |
| HR TASK 26 | HR & Payroll Portal | Payslips (`#payroll` -> `Payslips`) | 1–2 after finalize | **1** | 1–2 | **1** | COMPLETED | P3 | Context-preserving automatic tab switch (`_goTab("payslips", run.id)`) eliminates manual run re-selection. |
| HR TASK 27 | HR & Payroll Portal | Employee Self-Service (`#ess`) | 2–3 | **2** | 2 | **1** | COMPLETED | P3 | Clean 5-tab structure; slight overlap between `#ess -> My Roster & Shift Swaps` and Profile -> `#my-duty-roster`. |
| HR TASK 28 | HR & Payroll Portal | Exit & Clearance (`#exit`) | 2–3 | **2** | 2–3 | **2** | COMPLETED | P3 | Clean, focused checklist with low click overhead. |
| HR TASK 29 | HR & Payroll Portal | Reports & Analytics (`#reports`) | 3 | **2** | 3 | **1** | PARTIALLY COMPLETED | P2 | Simple layout; lacks Excel format and dedicated Headcount/Recruitment report options. |
| HR TASK 30 | HR & Payroll Portal | Personal Settings & Duty Roster (`#my-duty-roster` & `#settings`) | 2 | **1** | 2 | **1** | COMPLETED | P3 | Clean & minimal; only missing editable Scheduling Policy defaults under `HR & Payroll Defaults` (`HR TASK 18`). |
| MD TASK 01 | Medical Director Portal | Morning Governance Dashboard (`#dashboard`) | 3 (MFA login) + 1 action | **2** | 1–2 | **1** | COMPLETED | P2 | Actionable priority design; dense button typography (`12px` font / 28px compact action buttons) slightly hurts quick scanning on tablets. |
| MD TASK 02 | Medical Director Portal | Clinical Approvals — Care Plan Approval (`#approvals`) | 3 | **2** | 3 | **2** | COMPLETED | P3 | Structured workspace (`Care Plans`, `High-Risk Medications`, `Clinical Workflows` 3 tabs); filters (`All`, `Pending Review`, `Urgent / Critical`, `Overdue`) clear at 50+ scale. |
| MD TASK 03 | Medical Director Portal | Clinical Approvals — High-Risk Medication Approval (`#approvals`) | 3 | **2** | 3 | **2** | COMPLETED | P3 | Consistent approval workspace shared across Care Plans, Meds, and Workflows. |
| MD TASK 04 | Medical Director Portal | Clinical Approvals — Clinical Workflow Approval (`#approvals`) | 3 | **2** | 3 | **2** | COMPLETED | P3 | Uniform approval interaction across all 3 sub-tabs. |
| MD TASK 05 | Medical Director Portal | Policies & SOPs (`#policies`) | 3–4 | **2** | 2–3 | **2** | COMPLETED | P2 | 4 tabs mix type (`SOPs`, `Protocols`) with lifecycle (`Version Approvals`, `Published Guidelines`). |
| MD TASK 06 | Medical Director Portal | Clinical Audits & Follow-Ups (`#audits`) | 2–3 | **2** | 2 | **1** | COMPLETED | P3 | Notice table also renders `Create Follow-up` row button AND top `Assign Follow-up Action` button + `Follow-up Actions (2)` button (`audit_mdir_hf_out.json` lines 171–177) — slight button duplication. |
| MD TASK 07 | Medical Director Portal | Exceptional Access Governance (`#access`) | 3 | **2** | 3 | **2** | COMPLETED | P3 | Clear privacy banner + lifecycle tabs (`Pending Dual Approval 2`, `Active Temporary Access 1`, `Expired / Rejected / Revoked`). |
| MD TASK 08 | Medical Director Portal | Clinical Incident Review (`#incidents`) | 2–3 | **2** | 2 | **1** | COMPLETED | P3 | Focused 3-tab structure cleanly tracks investigation without modifying source report. |
| MD TASK 09 | Medical Director Portal | Root Cause Analysis & CAPA Approval (`#incidents`) | 3 | **2** | 2–3 | **2** | COMPLETED | P3 | Having 3 horizontal tabs alongside `Open Investigation` drawer that already contains RCA & CAPA creates slight navigation redundancy. |
| MD TASK 10 | Medical Director Portal | Department Oversight (`#departments`) | 1–2 | **1** | 1 | **1** | COMPLETED | P3 | Already crisp & low-clutter (`11` total buttons across 9 rows). |
| MD TASK 11 | Medical Director Portal | Quality Improvement (`#quality`) | 2 | **1** | 2 | **1** | COMPLETED | P3 | Compact 3-tab structure (`7` total buttons — exemplary simplicity!). |
| MD TASK 12 | Medical Director Portal | Governance Reports (`#reports`) | 2–3 | **1** | 2–3 | **1** | COMPLETED | P3 | Model simple reporting UI (reuses exact consistent pattern across MedDir & HR). |
| MD TASK 13 | Medical Director Portal | Personal Duty Roster & Leave (`#my-duty-roster` & Profile Menu) | 2 | **1** | 2 | **1** | COMPLETED | P3 | Clean personal scope. |

---

## Section D — Risk Register (Observed Defects & Credible Human-Error Risks)

| Risk ID | Portal | Tasks | Category | Observed Problem / Hazard | Potential Human Mistake | Real-World Consequence | Severity | Likelihood | Current Safeguards |
|---|---|---|---|---|---|---|---|---|---|
| **RSK-001** | Nurse Portal & Lab Portal | NUR-T10, LAB-T04, NUR-T04 | Observed Defect / Patient Safety | Pre-checked patient 2-identifier, fasting, consent, and handover acknowledgement checkboxes (`#nurseIdCheckName`, `#nurseIdCheckDob`, `#nurseFastingCheck`, `#opdIdCheckName`, `#opdIdCheckDob`, `#opdConsentCheck`, `#ackCheckPatients/Critical/Tasks`) default to `checked: true`. | Busy clinician clicks Confirm/Collect/Accept immediately without performing active verbal DOB/MRN wristband check. | Wrong Blood in Tube (WBIT), blood drawn from wrong patient (`PT-1001` vs `PT-1099` same-name patient), or unreviewed handover of unstable ward patient. | **Critical** | High | Manual unchecking currently possible, MRN/DOB printed above boxes (ineffective while pre-checked). |
| **RSK-002** | Laboratory Portal | LAB-T01, LAB-T11, LAB-T14 | Observed Defect / Patient Safety | `ConnectedLabUI` (`connected-lab-ui.js:728-875`) bypasses `canVerifyResults`, skips QC Pass execution check, pre-fills `"QC passed (L1/L2)"` comment placeholder, pre-fills hardcoded `"Dr. Hannah Sterling, MD, FCAP"` in `#verifySignatory`, and renders `Verify & Publish` to `LAB-2088` Phlebotomy Tech. | Phlebotomy Tech or MLS accidentally clicks `Verify & Publish` on an `ORD-SH-*` connected order during morning rush. | Unverified or QC-failed critical lab result released to Doctor & Nurse portals forged with Pathologist signature. | **Critical** | High | Core `TestingResultsModule` enforces `canVerifyResults` and `assertQcAllows`, but `ConnectedLabUI` ignores both. |
| **RSK-003** | HR & Payroll Portal | HR-T11, HR-T22, HR-T23 | Observed Defect / Financial Risk | `DataStore.computeCompensation()` (`data.js:1444-1454`) omits `"Fixed Monthly Salary"`, `"Per-Procedure Fee"`, `"Fixed Retainer"`, `"Revenue Sharing"`, and `"Combination Compensation"`, silently computing **`grossPay = 0`** (bonus-only) for 5 of 9 UI `COMP_MODELS`. | HR selects `"Per-Procedure Fee"` or `"Fixed Retainer"` from Compensation dropdown and runs monthly bulk payroll assuming system computed gross pay. | Employees receive GHS 0.00 base salary at month-end payroll cutoff. | **Critical** | High | Non-negative clamping (`clampPos`); UI form collects rates cleanly but engine drops them. |
| **RSK-004** | Nurse Portal | NUR-T06 | Observed Defect / Patient Safety | `handleSaveVitals()` (`clinical.js:874-881`) silently substitutes hardcoded `glucose=105`, `height=172`, `weight=70.5`, `bmi="23.8"` when nurse leaves those optional measurements blank. | Nurse enters routine BP/Temp/SpO2 and submits without entering weight/glucose, unaware false normal defaults were committed. | Fabricated weight (`70.5 kg`) & glucose (`105 mg/dL`) appear as clinical measurements affecting dosing or diabetic care. | **Critical** | High | Physiologic range checks validate non-blank core vitals cleanly. |
| **RSK-005** | Laboratory Portal | LAB-T06, LAB-T07 | Observed Defect / Patient Safety | Core `OrdersSamplesModule.moveSampleToTesting()` lacked a method-level `Rejected` status guard (`LAB-UAT-005`), although UI buttons hide it on rejected rows. | Rejected hemolyzed/QNS sample accidentally reactivated if triggered via stale tab or console state. | Rejected specimen processed into erroneous clinical report. | **Critical** | Low | Live Samples UI hides `Send to Processing` on rejected rows and renders red highlight + `Recollect` CTA. |
| **RSK-006** | Nurse Portal | NUR-T01, NUR-T22 | Observed Defect / Privacy & Access Risk | Nurse Portal has no authentication gate (`hasLoginGate=false`) and clicking `Sign Out` leaves `sessionStorage` `"authenticated"` active. | Nurse clicks Sign Out and leaves shared ward computer unattended. | Unrestricted PHI access by unauthorized ward visitors or actions falsely attributed to Sarah Johnson (`NUR-1024`). | **High** | High | Restricted chart masking (`PT-1002`) & Break-Glass audit mitigate sensitive chart leak. |
| **RSK-007** | Nurse Portal | NUR-T03, NUR-T04, NUR-T06, NUR-T07 | Potential Human-Error Risk | Wrong-patient selection under similar names (`PT-1001` vs `PT-1099` Rahul Sharma in Ward 2), aggravated by missing `My Assigned Patients` default filter (`assignedToSarahInSeed=0`) and `#clinical-care` vitals patient picker re-selection. | Interrupted nurse returns from Critical Alert or enters routine vitals/notes on the first Rahul Sharma returned. | Critical vitals or care notes logged to wrong patient. | **High** | Medium | MRN + Age + Bed displayed in patient banner and search rows. |
| **RSK-008** | Laboratory Portal | LAB-T02, LAB-T10, LAB-T15 | Observed Defect / Operational Risk | Dual stacked order tables (`ConnectedLabUI` `ORD-SH-*` vs Core `ORD-2026-*`) across `#orders-queue`, `#testing-results`, and `#reports-catalogue` (`tablesCount=2`). | Technician checks bottom table under 100-order rush and misses STAT order sitting in top table. | Missed/delayed STAT diagnostic turnaround. | **High** | High | Dashboard banner summarizes connected counts, but still splits attention. |
| **RSK-009** | HR & Payroll Portal | HR-T25 | Observed Defect / Missing Required Workflow | No `Supplementary Payroll Adjustment Run` workflow (`hasSupplementaryAdjUI=false`) exists for finalized payroll runs (`PR-2026-12`). | Payroll Officer alters next month salary manually or creates duplicate draft run to pay missed bonus. | Audit breakdown, double payout risk, or delayed wage correction. | **High** | High | Finalized run stays immutably locked (must preserve). |
| **RSK-010** | HR & Payroll Portal | HR-T13, HR-T17, HR-T18 | Observed Defect / Operational Risk | HR `#rostering` lacks Manager-vs-HR Submit/Publish separation and `Shift Swap Approvals` tab (`hasShiftSwapTab=false`), while `Scheduling Policy` constraints editor is completely unreachable (`hasEditableConstraintsInSettings=false`). | Employee submits swap via `My Duty Roster`, thinks it is approved, or Admin cannot verify/adjust rest-hour thresholds. | Unapproved shift absence or hidden compliance noncompliance. | **High** | Medium | Roster keeps unpublished swaps/drafts hidden from live `My Duty Roster`. |
| **RSK-011** | HR & Payroll Portal | HR-T02 | Observed Defect / Operational Risk | `Recruitment` `approveJob` skips separate Department Manager approval (`Pending Dept Approval` -> immediately `HR Approved (Posted)` in 1 click). | HR approves posting before Department Head verifies staffing need. | Unauthorized headcount posting. | **High** | Medium | `canApproveRecruitment` capability flag. |
| **RSK-012** | Laboratory Portal | LAB-T17 | Observed Defect / Operational Risk | `Appointments` allows double-booking identical bay/time slots (`apptDoubleBookBlocked=false`) and splits booking across 4 creation buttons. | Two walk-in/scheduled patients booked into Bay 1 at 09:00. | Overcrowded phlebotomy waiting room. | **Medium** | High | Type labels displayed on existing rows. |
| **RSK-013** | Nurse Portal | NUR-T03, SEC 39 | Observed Defect / Usability Risk | Global Search (`#globalSearchInput`) displays `Dr. Sneha Shah (undefined)` on appointment hits, plus residual `"Medora Medical Center"` & `Hospital Switcher` guide strings remain in Nurse `data.js`/`app.js`. | New nurse becomes confused about hospital scope or sees broken `(undefined)` clinical data. | Distrust in EHR search reliability. | **Medium** | High | Header facility text shows single `City General Hospital`. |
| **RSK-014** | Nurse Portal & Cross-Portal | NUR-T02, NUR-T05, SEC 42 | Observed Defect / Usability Risk | `#tasks-inpatient` renders `97` simultaneous buttons (3 inline Exception buttons/row), MedDir renders `28` buttons <32px high, base `bodyFont` is `12px` across Nurse & MedDir, `#toastContainer` blocks Lab `#profilePillBtn`, and empty searches render bare strings with no Reset CTA. | Tired nurse mis-clicks `Exception: Patient Refused` or misses small action buttons on smaller ward laptops. | Accidental task cancellation & high cognitive fatigue. | **Medium** | High | Zero mobile horizontal overflow (`0px` overflow at `390x844`). |
| **RSK-015** | Cross-Portal (All 4) | SEC 50 (Concurrency) | Prototype Architecture Risk | Two open browser tabs share `localStorage` via unsynchronized `DataStore._cache` (`XPORT-UAT-004` verified); cross-portal sync uses localStorage (`medora_shared_lab_orders_v1`) or in-portal simulation. | Staff edits a patient/employee record in Tab 2 while Tab 1 just saved a leave approval or lab verification. | Silent lost-update overwrite across browser tabs. | **High** | Medium | Single-tab prototype scope documented; backend concurrency lock deferred to post-prototype phase. |

---

## Section E — Screen and Tab Necessity Matrix

| Portal | Current Screen / Tab | Actual User Purpose | Frequency | Complexity | Duplicates Another? | Needs Independent Nav? | Can Be Contextual? | Merge / Consolidate Opportunity | Required Functionality to Preserve | Classification |
|---|---|---|---|---:|---|---|---|---|---|---|
| Nurse | `#dashboard` + Bottom Handover Card | Shift workspace & handover entrypoint | Continuous | 3 | No | Yes | No | No (add Shift/Supervisor banner + My Patients default) | KPIs, Urgent Work Queue, Critical Banner, Handover Card | **Simplify** |
| Nurse | `#tasks-inpatient` (My Tasks / Doctor Orders / Admissions) | Shift tasks, orders & ward census | High | 4 | Partial (`My Tasks` vs Dashboard) | Yes | No | Move 3 inline Exception buttons/row to modal/kebab | Overdue alerts, Doctor Orders, Refusal/Unavailable logging | **Simplify** |
| Nurse | `#patients/assessment` standalone button | Dead-end wrapper opening empty Assessment screen without patient | Low | 3 | Yes (`#patient-detail` -> Start Assessment) | No | Yes (`#patient-detail`) | Merge into `#patient-detail` / Task CTA | GCS/Fall/Braden & Nursing notes | **Move into contextual details** |
| Nurse | `#patient-detail` -> `Medications` CTA + `Medications & Vitals` tab | View & document patient vitals/MAR | High | 3 | Partial overlap between header CTA & tab | No | Yes | Keep 1 `Medications & Vitals` tab + direct `Record Vitals` CTA | 2-ID & 5-Rights | **Remove duplicate presentation** |
| Nurse | `#clinical-care` (`Vital Signs` + `Ward Med Round`) | Vitals queue & ward eMAR | Very High | 4 | No (eMAR hidden here) | Yes | Yes (promote eMAR visibility) | Expose `Ward Med Round (eMAR)` directly from Sidebar or Quick Nav | Unchecked 5-Rights, allergy gate, physiologic bounds | **Simplify** |
| Nurse | `#medication-laboratory` (`Lab Collection Tasks 6` + `Pending Collection 3`) | IPD lab draw queue | High | 4 | Yes (`Lab Collection Tasks` overlaps `Pending Collection`) | No | No | Merge `Lab Collection Tasks` & `Pending Collection` into 1 `Pending Collection & Handover` tab | Path A/B/C authorization, barcode, dispatch | **Merge with another screen** |
| Nurse | `#care-monitoring` (`All Care Plans 8` vs `Active Plans 7`) | Care plans & RPM tracking | Medium | 3 | Pill filter redundancy | Yes | Contextual Task link | Default to `Active Plans` + surface due Care tasks in `Today's Work` | RPM `device_home` vs `clinical_facility` provenance | **Simplify** |
| Nurse | `#settings/leaves` vs `#my-duty-roster` | Personal Leave vs Personal Roster/Swap | Occasional | 3 | Split personal HR tasks across Settings & Roster | No | Yes (`Profile -> My Duty Roster & Leave`) | Link `Leave` directly inside `My Duty Roster` & Profile menu | Balance validation & roster vs attendance disclaimer | **Simplify** |
| Lab | `#orders-queue` dual `#connectedOrdersHost` + `#ordersTableContainer` | Incoming IPD/OPD & Core Lab Orders | Continuous | 4 | Yes (`tablesCount: 2` on same screen) | No | No | Merge `#connectedOrdersHost` rows into `#ordersTableContainer` with `IPD Nurse / OPD Lab` badge | Order charges, Print slip, Continuous Workspace, STAT sort | **Remove duplicate presentation** |
| Lab | `#samples` (4 tabs: Pending OPD, Receiving & Verification, Rejection & Recollection, Tracking & Storage) | Specimen intake & custody | Continuous | 2 | No (Already simplified from 6 to 4; Labels tab removed) | Yes | Yes (Print/Reprint stays inside Collect & Details) | Keep 4 tabs as-is | Unchecked 2-ID, Recollection `-RE` chain, Custody log | **Keep** |
| Lab | `#testing-results` dual Connected + Core tables | Processing, QC, Result Entry & Verification | Continuous | 3 | Yes (`tablesCount: 2`, bypasses QC/Pathologist gates) | Yes | No | Merge Connected `ORD-SH-*` into Core `TestingResultsModule` pipeline | Mandatory L1/L2 QC pass, Pathologist-only verification, correction history | **Merge with another screen** |
| Lab | `#communications` (5 tabs: Doctor Chat, Patient Comms, Notifications, Critical Results, Clinical Alerts) | Clinical messages & lab alerts | High | 3 | Yes (3 overlapping notification/alert tabs) | Yes | Yes (`Open Order Workspace`) | Merge `Notifications`, `Critical Results`, `Clinical Alerts` into 1 priority-sorted `Alerts & Notices` tab | Mandatory Read-Back on critical panic values | **Merge with another screen** |
| Lab | `#reports-catalogue` dual Connected + Core Report tables | Published PDF reports, Ops Analytics, Catalogue | High | 2 | Partial (`tablesCount: 2` for Connected vs Core) | Yes | No | Unify published report rows into 1 list; keep 3 tabs (`Published Reports`, `Operational Reports`, `Test Catalogue`) | Digital signature, historical ref range immutability | **Remove duplicate presentation** |
| HR | `#employment` standalone sidebar page | Contract & employment edits | Medium | 2 | Yes (`Staff Directory -> Inspect -> Overview/Contract`) | No | Yes (`#hrDrawerOverlay`) | Merge into `Staff Directory` (`Contracts & Employment` tab/filter) | 6 contract types & version history | **Merge with another screen** |
| HR | `#compensation` standalone sidebar page | 9 compensation salary structures | Medium | 4 | Yes (`Staff Directory -> Inspect -> Compensation`) | No | Yes (`#hrDrawerOverlay`) | Merge per-employee edit into `#hrDrawerOverlay`; keep `#compensation` only if Bulk Pay Structure Review needed | Effective-dated history & 9 models (`computeCompensation`) | **Simplify** |
| HR | `#rostering` (3 tabs) & Missing Scheduling Policy UI | Department roster, schedule generation & swaps | High | 3 | No (3 tabs clean) | Yes | Policy in `#settings` | Add `Swap Approvals` badge/tab in `#rostering`; place `Scheduling Constraints` inside `#settings -> HR & Payroll Defaults` | Tier 1 rest limits, licence/leave exclusion | **Simplify** |
| HR | `#ess -> My Roster & Shift Swaps` vs `#my-duty-roster` | Employee personal roster view | High | 2 | Partial (2 different UIs for personal roster) | No | Yes | Point `ESS -> My Roster` to unified `MyDutyRoster` renderer | Strict logged-in employee isolation (`canAccessESSOnly`) | **Remove duplicate presentation** |
| HR | `#attendance` (`Attendance Exceptions 2` default) & `#leave` (`Review` drawer) | Exception triage & leave impact review | High | 1 | No | Yes | Yes (`Approve & Resolve`, `Review`) | No — keep as model reference UX across ecosystem | Deduplication, overlap/balance/shift-impact checks | **Keep** |
| MedDir | `#policies` (`SOPs`, `Clinical Protocols`, `Version Approvals`, `Published Guidelines`) | Versioned clinical policy oversight | Medium | 2 | Partial (Mixes Category tabs + Lifecycle tabs) | Yes | No | Keep 2 lifecycle tabs (`Pending Approval`, `Published & Superseded`) + `SOP / Protocol` filter pill | Approved-only publication gate | **Simplify** |
| MedDir | `#incidents` (3 tabs + `Open Investigation`) | Incident, RCA & CAPA oversight | High | 2 | No | Yes | Yes (`Open Investigation`) | Keep 3 tabs or add `Overdue CAPA` filter chip cleanly | Immutable incident evidence, CAPA != Closure | **Keep** |
| MedDir | `#departments` (`Needs Attention Only`) & `#quality` & `#reports` | Executive oversight, KPIs & governance PDFs | High | 1 | No | Yes | Yes | Keep as-is — exemplar concise executive UX | Safe `N/A` zero-denominator & approved-only report export | **Keep** |

---

## Section F — Button, Filter & Navigation Simplification

### 1. Excessive Buttons, Duplicate Controls & Filter Simplification

| Portal | Screen / Location | Control Issue Type | Current Control Presentation | Why It Hurts Users | Recommended Placement / Action |
|---|---|---|---|---|---|
| Nurse | `#tasks-inpatient` rows | Button Bloat | 97 visible buttons (inline `Start Now`, `Add/View Notes`, `Update Status`, `Exception: Patient Refused`, `Exception: Equipment Unavailable`, `Exception: Requires Assistance`, `Hand Over`) | Excessive cognitive clutter & mis-click risk | Keep 1 Primary CTA (`Start` / `Complete`) + 1 `⋮ Actions` menu (`Add Note`, `Record Exception`, `Hand Over`). |
| Nurse | `#medication-laboratory` header | Prototype / Admin Meta Buttons | 5 top buttons including `Lab Staff Profile`, `Open Lab Portal`, `Simulate Doctor Order` beside clinical buttons | Confuses newly hired nurse and breaks clinical portal context | Move `Lab Staff Profile`, `Open Lab Portal`, `Simulate Doctor Order` into collapsible `Prototype Simulation Bar` or Settings. |
| Nurse | `#clinical-care/vitals` header | Duplicate Button | Both `Escalate to Doctor` AND `Escalate Patient Now` rendered near top | Two identical escalation triggers cause confusion under emergency | Keep 1 prominent red `Escalate Emergency` CTA. |
| Nurse | `#clinical-care` -> `Administer` Modal | Irrelevant Multi-State Controls | All 4 dropdown pickers (`Side Effects`, `Hold Reasons`, `Missed Reasons`, `Refusal Reasons` — 33 controls) visible at once | Overwhelms nurse when recording a simple `Given` dose | Show ONLY the matching dropdown for the selected radio/pill (`Given` -> Side Effects; `Held` -> Hold Reason; etc.). |
| Lab | `#orders-queue/appointments` | Duplicate Creation Buttons | 4 top buttons: `Schedule Sample Collection`, `Walk-in Registration`, `Home Sample Collection`, `Care Program Appointment` | Redundant entry points for 1 entity (`Appointment`) | Consolidate into 1 `+ New Appointment` button with `Visit Type` selector inside modal. |
| Lab | `#operations` Inventory | Duplicate Request Buttons | Separate `New Request` & `Report Equipment Issue` buttons | Fragmented inventory/maintenance request initiation | Combine into 1 `+ New Request` button -> Choose `Reagent / Consumable / Equipment Issue`. |
| Lab | `#orders-queue` Connected Table | Unauthorized Role Action | `Verify & Publish`, `Enter Result`, `Ack Crit` shown to Phlebotomy Tech (`LAB-2088`) | Role boundary violation & clinical safety risk | Strictly filter row actions by `Auth.getCurrentUser()` role permissions. |
| HR | `#staff` Table rows | Destructive Inline Button | `Remove` button exposed right next to `Inspect` on every directory row | Accidental staff record deactivation/removal at 1,000 scale | Move `Offboard / Archive` inside `#hrDrawerOverlay` (`Inspect`) with confirmation guard. |
| HR | `#hrDrawerOverlay` Overview tab | Duplicate Navigation Buttons | 4 extra jump buttons (`Documents`, `Licence & Credentials`, `Attendance`, `Assigned Roster`) duplicating drawer top tabs | 12 tab-like buttons inside drawer create unnecessary noise | Remove the 4 redundant jump buttons; keep clean 8 top tabs. |
| MedDir | `#audits` Top Bar | Duplicate Pill | `Assign Follow-up Action` + `Follow-up Actions (2)` beside `Follow-up Actions 1 Overdue` tab | Duplicate shortcut next to existing tab | Keep tab + inline `+ Create Follow-up` inside Audit finding drawer. |
| All 4 | `#my-duty-roster` Filter Bar | Excessive Date Presets | 7 date filter pills (`Today`, `This Week`, `Next Week`, `This Month`, `Upcoming Shifts`, `Previous Shifts`, `Custom Range`) | Filter bar wrapping/density on smaller laptops | Keep 4 defaults (`Today`, `This Week`, `Upcoming`, `History + Custom`). |
| All 4 | All Search & Empty States | Missing Recovery Action | Generic text (`"No matching patients found."`, `"No staff records match the current filters."`, `"No matching care plan requests."`) | Leaves user stranded after filtering | Add active filter summary + `Reset Filters` button to every empty state. |

### 2. High-Pressure, Search, Back Navigation, Common UX & Accessibility Audit (Parts 12–13)

- **Profile Menu Comparison (Section 35):** All 4 portals expose `My Duty Roster` inside Header Profile Dropdown. However, Nurse includes `Leave & Holidays` directly inside Profile (`#settings/leaves`), whereas HR puts personal `My Leave` inside Admin `#leave`, Lab puts `Leave & Holidays` under `#settings`, and Medical Director omits `Leave & Holidays` from Profile completely. **Recommendation:** Standardize all 4 Profile menus to: `My Profile`, `My Duty Roster & Leave`, `Preferences`, `Change Password`, `Sign Out`.
- **Back Navigation & Workflow Interruption (Sections 37, 50):** Global Back bar hides cleanly on `#dashboard` across all 4 portals and preserves previous module context when returning from `#my-duty-roster` or `#patient-detail`. However, Nurse mid-form vitals (`clinical.js`) lost unsaved entries if user clicked sidebar `#critical-alerts` during an emergency alert without first hitting `Save Draft`, and Lab's `#toastContainer` top-right overlay temporarily blocked pointer clicks on `#profilePillBtn` after login (`audit_lab_hf2.js`).
- **Emergency During Routine Work & Similar Patients (Sections 43–44):** Dashboard & `#critical-alerts` keep critical alerts non-dismissible, and `PT-1001` vs `PT-1099` (`Rahul Sharma` in `Ward 2`) are distinguishable by `MRN/Age/Bed`. **Critical Risk:** Pre-checked 2-ID boxes in Nurse IPD (`#nurseIdCheckName/Dob`) & Lab OPD (`#opdIdCheckName/Dob`) defeat the primary human barrier against same-name patient misidentification.
- **Dashboard Usefulness & Notifications (Sections 36, 38):** HR (`Today's Priority HR Queue`) & Medical Director (`CRITICAL SAFETY ALERT` + `Pending Action: Yes`) offer exemplary actionable dashboards. Nurse Dashboard lacks `My Assigned Patients` filter (`assignedToSarahInSeed=0`), and Lab Dashboard renders identical verification/entry actions to Phlebotomy Techs. Nurse Notification Bell mixes routine Q4H vitals with STAT alerts.
- **Empty States, Errors & Accessibility (Sections 40–42):** Mobile viewports (`390x844`) had **0px horizontal overflow** across all 4 portals (`audit_deep_cross.js`). However, base typography measures **12px** across Nurse & Medical Director (`a11yProbe.bodyFont: 12`), Medical Director renders **28 buttons under 32px tall**, Global Search in Nurse leaks `Dr. Sneha Shah (undefined)`, and empty search results show bare sentences without a `Reset Filters` CTA.

---

## Section G — Form Simplification Matrix

| Portal | Form | Current Fields | Mandatory Fields | Optional Fields | Auto-Retrievable Context | Conditional / Collapsible Section | Repeated Entry Issues | Critical Safety / Structural Fix Needed |
|---|---|---|---|---|---|---|---|---|
| Nurse | Record Vitals (`#clinical-care/vitals`) | 13 | BP (`Systolic`/`Diastolic`), `Pulse`, `SpO2`, `Temp`, `RR` (verified patient ID) | Pain, Glucose, Notes, Height, Weight, BMI, Cholesterol, Other Manual | Patient Name/MRN/Bed, Prior Baseline Vitals, Recorded Timestamp (`now`) | Anthropometrics (`Height/Weight/BMI`) & `Cholesterol` & `Other Manual` behind `+ Additional Observations` toggle | Choosing patient dropdown if opened from header instead of patient row | CRITICAL: `clinical.js:874-881` silently saves `glucose=105, height=172, weight=70.5, bmi="23.8"` when blank! Store `null` if omitted. |
| Nurse | Initial Nursing Assessment (`#patient-detail`) | 14 | Assessment Classification *, Chief Complaint *, Allergy Check, Fall/Braden core safety screen | Specialized Body Systems & Supplemental notes | Demographics, Allergies, Admission Date, Attending MD, Latest Vitals | System Exams collapsed by specialty; replace 3 parallel note textareas (`Nursing`, `SBAR/SOAP`, `Observation`) with 1 Note Type toggle + textarea | None in patient banner (dead-end `#patients/assessment` wrapper lacks patient) | Remove empty `#patients/assessment` top button unless a patient is picked first. |
| Nurse | eMAR Administer Modal (`#clinical-care`) | 5 checks + 5 dropdowns/inputs | All 5-Rights (`Patient, Drug, Dose, Route, Time` UNCHECKED), Allergy Ack (UNCHECKED if flagged), Outcome (`Given/Held/Missed/Refused`) | Admin notes, lot number | Patient, Drug, Dose, Route, Scheduled Time, Allergies | Show ONLY reason selector matching chosen Outcome | None | Already fixed pre-checked 5-Rights & Allergy checkboxes; declutter simultaneous outcome pickers. |
| Nurse & Lab | Specimen Collection (`NurseLabFlow` IPD & `ConnectedLabUI` OPD) | 3 safety checks + draw fields | Unchecked 2-ID (`Name+MRN`, `DOB`), Unchecked Fasting/Consent, Specimen Integrity check, Draw Site | Collection comments, reprint count | Order ID, Test Name, Required Tube Type, Collector Name, Timestamp | Fasting box shown ONLY when `fastingRequired === true` | Barcode step separated from Dispatch in Nurse IPD (`Sample Handover` tab) | CRITICAL: Uncheck `#nurseIdCheckName`, `#nurseIdCheckDob`, `#nurseFastingCheck`, `#opdIdCheckName`, `#opdIdCheckDob`, `#opdConsentCheck` immediately! |
| Lab | Result Entry (`ConnectedLabUI.openResultEntryModal`) | 5 | Measured Numeric/Qualitative Value, Locked Assay Unit, Interpretation Flag (Auto-computed) | Analytical comment, instrument flag | Logged-in MLS/Tech (`read-only` — remove editable `#entryTechName`), Reference Range, Last Prior Result | Critical Alert Read-Back panel triggered if value exceeds panic bounds | Re-picking `Workflow Transition` & re-typing unit inside value box | Lock units separately (`hasUnits: false` fixed), bind Tech ID read-only, enforce active QC Pass check. |
| HR | Compensation Setup & Payroll Inputs (`#compensation` & Onboarding) | 9-model selector + all rate fields | Effective Date, Compensation Model (`1..9`), Primary Base/Rate matching chosen model | Bonus target, other fixed allowance | Employee ID, Dept, Currency (`GHS`) | Show ONLY rate inputs applicable to active model (e.g., `% Revenue Share` only for Revenue Sharing; hide monthly salary on Per-Procedure) | Model mismatch (`data.js:1444-1454` omits 5/9 UI labels) | CRITICAL: Implement exact formulas for all 9 `COMP_MODELS` in `DataStore.computeCompensation()`. |
| HR | Onboarding Wizard (`Add Staff`) | 5-step multi-field form | MPI Link/Create, Legal Name, Dept, Start Date, Contract Type, Compensation Model, Bank Method | Secondary docs, middle notes | Demographics + Verified National ID/Degree from `professionalIdentities` & `identityDocuments` when Option 1 Existing MPI chosen | Skip New Identity inputs when Existing MPI linked; filter required documents by Clinical vs Admin role | None when Option 1 MPI used properly | Default step 1 to Search Existing MPI first to prevent duplicate identities. |
| Lab | New Appointment (`#orders-queue/appointments`) | 4 separate modals | Patient, Visit Type (`Scheduled/Walk-In/Home/Care Program`), Date/Time Bay | Notes | Home Address (only if `Visit Type === Home Collection`), Care Program (if linked) | Address field hidden unless `Home Collection` selected | 4 duplicate trigger modals | Enforce time+bay double-booking prevention (`apptDoubleBookBlocked`). |

---

## Section H — Current vs Simplified Workflows (All 88 Tasks)

| Task ID | Portal | Current Workflow | Proposed Simplified Workflow | Est. Clicks Saved |
|---|---|---|---|---|
| NURSE TASK 01 | Nurse Portal | Portal opens directly to `#dashboard` (no login gate); Today's Shift card was removed from home screen, `assignedToSarahInSeed` is `0`, so nurse sees all 12 facility patients and must open Profile (`#profilePillBtn`) -> `My Duty Roster` (`#my-duty-roster`) to view shift timings. | Sign In / Confirm Active Nurse -> Compact top strip (`Day Shift 07:00-15:30 · Ward 2 · Charge Nurse: Preeti Desai`) + `My Assigned Patients` filter ON by default -> One-click `Today's Work`. | 3 (0 to open portal, 2 to inspect My Duty Roster, 1 Back) -> 1–2 |
| NURSE TASK 02 | Nurse Portal | Dashboard shows unified queue (`All (34)`, `Urgent / Overdue (6)`, `Medications Due (6)`, `Vitals Due (4)`) PLUS sidebar `Tasks & Inpatient` (2nd sidebar item) shows 3 sub-tabs (`My Tasks`, `Doctor Orders`, `Admissions & Inpatient`) where every row renders 7–8 buttons (`97` visible buttons total). | Dashboard Today's Priority Queue (with `Overdue` pinned top) + `#tasks-inpatient` keeping 1 Primary Row CTA (`Start` / `Complete`) and moving Exceptions/Handover into 1 `⋮ More` menu. | 2–4 -> 1–2 |
| NURSE TASK 03 | Nurse Portal | Sidebar -> `Patients & Records` -> Search -> click `Details` -> opens `#patient-detail?id=...` which displays 4 top quick actions (`Start Assessment`, `Record Vitals`, `Medications`, `Tasks`) + `Add Note` + 7 sub-tabs (`Overview`, `Tasks & Updates`, `Notes & Updates`, `Medications & Vitals`, `Lab Orders`, `Care Plan & Visits`, `Going Home`). | Dashboard / Tasks `Start Assessment` -> opens `#patient-detail` pinned banner -> `Overview & Initial Assessment` with prominent `Newly Admitted` tag and clean MRN+DOB+Bed diff highlight. | 3–4 -> 2 |
| NURSE TASK 04 | Nurse Portal | Dashboard bottom `#dashboardBottomHandoverCard` (or `Tasks & Inpatient` -> `Shift Handover`) -> `Incoming Handover` tab -> Review snapshot + clarification box + Explicit Acknowledgement checkboxes + `Accept Handover`. | Dashboard Bottom Handover Alert -> `Review My Assigned Patients (N)` -> Unchecked 3 Safety Checkboxes + Red Highlight for Post-Submit Alerts -> `Accept` -> Charge Nurse Sign-off. | 4–6 -> 3–4 |
| NURSE TASK 05 | Nurse Portal | Patients & Records -> Details -> `Start Assessment` button -> scrolls down inline assessment + 3 different note textareas (`Nursing Notes`, `Progress Notes SBAR/SOAP`, `Patient Observation Notes`). | Tasks (`Start Admission Assessment`) -> Opens directly in patient context -> Section 1 Mandatory Core (Chief Complaint, Allergy confirm, GCS/Fall/Braden) -> Collapsible Section 2 Body Systems -> 1 Unified Note Type + Save. | 4–5 -> 2–3 |
| NURSE TASK 06 | Nurse Portal | Dashboard / Clinical Care -> `Open Vitals` -> `#clinical-care/vitals?patientId=PT-1001` -> displays patient vitals form containing **13 fields** including `Capillary Blood Glucose`, `Height`, `Weight`, `Computed BMI`, `Total Cholesterol (mg/dL) (If applicable)`, `Other Manual Vitals`, plus Chart below. | Dashboard / Tasks `Record Vitals` -> Opens compact 6-core vitals form (BP, HR, SpO2, Temp, RR, Pain + optional collapsible glucose/anthropometrics returning `null` if blank) -> `Submit & Verify Vitals` -> Auto-prompt Escalate only if critical. | 3 -> 2 |
| NURSE TASK 07 | Nurse Portal | Dashboard CTA or Sidebar `Clinical Care` -> `Ward Med Round` tab (`#clinical-care` sub-tab — NOT a top-level sidebar item!) -> Click `Administer` -> opens `#modalOverlay` with 5 Rights checkboxes + Outcome buttons (`Given`, `Held`, `Missed`, `Refused`) + multiple dropdowns all visible at once. | Dashboard `Review Medication` or Sidebar `Ward Med Round` -> Click `Verify & Give` on dose -> Clean modal showing 5-Rights + Allergy Gate -> Select `Given` / `Hold` / `Refuse` -> conditionally reveal ONLY matching reason selector -> Confirm. | 4–5 -> 3 |
| NURSE TASK 08 | Nurse Portal | Sidebar -> `Tasks & Inpatient` -> `Doctor Orders` tab (not directly shown on Home Dashboard where header subtitle says `0 Pending Doctor Orders` even when tasks derived from Dr. Rajesh Mehta sit in `My Tasks`). | Unified `Today's Work` badge `Doctor Orders (N)` opens row directly -> `Complete Order` or `Record Exception` inside patient context. | 3–4 -> 2 |
| NURSE TASK 09 | Nurse Portal | Sidebar `Lab Orders` (`#medication-laboratory`) shows ALL orders plus 5 top bar buttons (`Standing Protocol Order`, `Request Doctor Order`, `Lab Staff Profile`, `Open Lab Portal`, `Simulate Doctor Order`). | Order row or Patient `Lab Orders` -> Auto-identifies Path A (`Collect Specimen`), or offers 1 clean `+ Order Lab (Protocol / Request MD)` button with pre-selected patient. | 3–5 -> 2–3 |
| NURSE TASK 10 | Nurse Portal | Lab Orders -> `Pending Collection` / `Lab Collection Tasks` -> `Collect Specimen` modal -> separate Barcode preview -> separate `Sample Handover` tab dispatch. | Lab Orders (`Pending Collect`) -> `Collect & Label` (with **unchecked** 2-ID + Fasting boxes, auto barcode + `Print Label`) -> 1-click `Mark Collected & Send to Lab`. | 5–6 -> 3–4 |
| NURSE TASK 11 | Nurse Portal | Nurse -> `Lab Orders` (`#medication-laboratory`) -> inspects top alert banner (`Recollect ORD-SH-1006`) or switches across 5 tabs (`Collection History`, `Lab Results & Reports`) -> clicks `Track Lab Status`. | Lab Orders (`Action Needed` pinned top for Recollections & Pending Draws -> `In Lab Progress` -> `Published Reports`). | 2–3 -> 1–2 |
| NURSE TASK 12 | Nurse Portal | Sidebar -> `Lab Orders` -> `Lab Results & Reports` tab -> `Review & Notify MD` -> modal -> Send. | Keep `Review & Notify MD` inside `#patient-detail -> Lab Orders` AND trigger directly from critical lab notification item. | 3 -> 2 |
| NURSE TASK 13 | Nurse Portal | Sidebar -> `Care Plans & Monitoring` -> `All Care Plans (8)` / `Active Plans (7)` -> `Details` -> goal list & interventions. | Surface due Care Plan activity in `Today's Work` (`Care` tag) + keep full plan accessible in `#patient-detail -> Care Plan & Visits`. | 3–4 -> 2 |
| NURSE TASK 14 | Nurse Portal | Care Plans & Monitoring -> Care Programs (`3`) -> RPM panel (`#patient-detail -> Care Plan & Visits` / `Medications & Vitals`) -> Clear or Escalate RPM alert (`DataStore.clearRPMAlert` / `escalateRPMAlert`). | Show `Home RPM Breach` item in Alerts/Today's Work with clear `Unverified Home Device` pill -> `Call/Confirm & Clear` or `Escalate to MD`. | 3–4 -> 2 |
| NURSE TASK 15 | Nurse Portal | Red/critical top banner on Dashboard (`Review & Ack`, `Open Alerts Desk`) OR Sidebar `Critical Alerts & Escalations` (`#critical-alerts`: `All Alerts (3)`, `Critical Alerts (2)`, `Warnings (1)`, `Escalation History (1)`, `Resolved Alerts (0)`). | Pinned Critical Alert Banner (`Open Patient + Acknowledge/Escalate` in 1 click) + Segmented Bell (`Critical/Urgent` top, `Reminders/Info` collapsible below). | 2–3 -> 1–2 |
| NURSE TASK 16 | Nurse Portal | Open `PT-1002` -> restricted badge + `Request Access` / `Consent` controls -> OR navigate sidebar `Consent Management` (`#consent`, 9 rows, `View`, `Print`, `Upload`, `Request`). | Keep inline `Request Access / Emergency Break-Glass` right on restricted chart banner (`PT-1002`); use `#consent` purely for document registry. | 2–3 -> 2 |
| NURSE TASK 17 | Nurse Portal | Patient Detail (`PT-1001`) -> `Care Plan & Visits` or `Going Home (Discharge)` (`Education Follow-ups: 3`) -> open education modal/section. | Direct `Complete Teaching` link inside `Going Home (Discharge)` checklist + patient Tasks. | 4 -> 2–3 |
| NURSE TASK 18 | Nurse Portal | Sidebar `Patients` -> `Details` -> `Going Home (Discharge)` tab (or `Tasks & Inpatient` -> `Admissions & Inpatient` -> Discharge). | Reconcile single accurate counter (`5 Items Remaining Before MD Discharge`) with inline `Resolve` link beside each pending item. | 3–4 -> 2 |
| NURSE TASK 19 | Nurse Portal | Dashboard bottom card -> `Shift Handover` -> `Outgoing Handover` -> select ward, shift, incoming nurse -> select patients -> type notes -> Submit. | `End Shift & Handover` CTA -> Pre-selects nurse's active caseload with live `Remaining Unfinished Items` badge -> Confirm Receiver -> Add Exception Note -> Submit. | 5–7 -> 3–4 |
| NURSE TASK 20 | Nurse Portal | Header `#profilePillBtn` -> `My Duty Roster` -> opens `#my-duty-roster` matched automatically to `NUR-1024`. | Keep As Is (`Profile -> My Duty Roster`). | 2 -> 2 |
| NURSE TASK 21 | Nurse Portal | Split across TWO locations: Profile -> `Leave & Holidays` (`#settings/leaves`, buried inside Workstation `Settings & Preferences`) for leave requests, AND Profile -> `My Duty Roster` -> `Request Shift Swap` for shift swaps! | Link Leave & Shift Swap together inside `My Duty Roster` (`Requests & Leave` tab) while keeping Profile shortcut. | 3–4 -> 2 |
| NURSE TASK 22 | Nurse Portal | Profile `#profilePillBtn` -> `Sign Out` (or Settings -> `Logout`) -> shows modal only without End-Shift summary, AND leaves `sessionStorage` `"authenticated"` active! | `Sign Out / End Shift` -> Shows concise non-blocking summary (`N` meds due, `N` unhanded pts, Handover status) -> `Confirm Sign Out` clears `sessionStorage` & shows Lock/Login screen. | 2 -> 2 |
| LAB TASK 01 | Laboratory Portal | Login (`Quick Demo Sign In` or Email+Pass+OTP) -> `#dashboard` shows `Laboratory Overview` + `Connected Nurse & Lab Sample Collection Flow` 8-box status strip + KPIs + `Pending` queue table. | Sign In -> Role-tailored `My Priority Queue` (Phleb: Pending Collect + Recollect; MLS: Received/In-Processing/QC/Entry; Pathologist: Critical + Awaiting Sign-Off). | 2 (Quick Demo) or 3 (MFA) + 1 queue click -> 1–2 |
| LAB TASK 02 | Laboratory Portal | Sidebar `Orders & Queue` (`#orders-queue`) displays **TWO separate order tables stacked on one page** (`tablesCount: 2`: `#connectedOrdersHost` for `ORD-SH-*` on top + Core `#ordersTableContainer` for `ORD-2026-*` below). | Single Unified `Orders` Table (`#orders-queue`) showing Source pill -> Click row CTA (`Accept` -> opens single continuous `Order Workspace`). | 2–3 -> 2 |
| LAB TASK 03 | Laboratory Portal | Core `Orders` -> `Details` / `Order Workspace` Stage 2 (`Charges & Print Order`) renders test prices snapshot (`ORD-2026-4118` protected from Catalogue price edits) + `Print Order` button. | Merge connected `ORD-SH-*` orders into Core `OrderWorkspace` so every order includes inline read-only Charges + Print Slip. | 2 -> 1–2 |
| LAB TASK 04 | Laboratory Portal | Samples (`#samples`) -> Tab 1 `Pending Collection (OPD) (2)` -> click `Collect Sample` -> modal opens (`Preview / Print Label` + `Collect Sample & Generate Barcode`) -> automatically advances to Processing without duplicate Receive. | Samples -> `Pending Collection (OPD)` -> `Collect Sample` -> Unchecked 2-ID + Consent + Specimen Adequacy check -> `Print Label & Send to Processing`. | 3 -> 3 |
| LAB TASK 05 | Laboratory Portal | Samples (`#samples`) -> Tab 2 `Receiving & Verification (1)` -> displays sub-pills `All Actionable (1)`, `1. Receive from Nurse (1)`, `2. Verify Specimen (0)` -> `Receive & Verify` CTA. | Keep Merged `Receiving & Verification` tab + Barcode scanner quick-focus input at top. | 2–3 -> 2–3 |
| LAB TASK 06 | Laboratory Portal | `Samples` -> `Receiving & Verification` (`2. Verify Specimen`) -> inspect integrity checklist -> `Accept -> Send to Processing` or `Reject -> Recollection`. | Keep inside merged `Receiving & Verification` tab (`Confirm Receipt -> Verify Integrity -> Accept or Reject`). | 2–3 -> 2 |
| LAB TASK 07 | Laboratory Portal | Samples -> Tab 3 `Rejection & Recollection (1)` -> displays rejected orders with `Recollection Required` + reason (`Quantity Not Sufficient (QNS)`) -> `Details` / `Collect Replacement`. | Keep Tab 3 `Rejection & Recollection` + lock rejected barcode in barcode scanner lookup (`Error: Barcode REJECTED — Use replacement BC-...`). | 2–3 -> 2 |
| LAB TASK 08 | Laboratory Portal | Separate `Phlebotomy Labels` tab has already been REMOVED (`audit_lab_hf_out.json`: `hasPhlebotomyLabelsTab: false`). Label preview/print sits inside `Collect Sample` modal AND `Print Label` button sits inside `Receiving & Verification` / `Details` / Kebab menu. | Keep As Is (integrated inside Collection, Verification row, and Specimen Details). | 1–2 -> 1–2 |
| LAB TASK 09 | Laboratory Portal | Samples -> Tab 4 `Tracking & Storage (6)` -> row actions (`Order`, Kebab -> `Storage Location`, `Print Barcode Label`, `Chain of Custody`). | Keep As Is (link `Storage & Custody` inside Order Details drawer too). | 2–3 -> 2 |
| LAB TASK 10 | Laboratory Portal | Sidebar -> `Testing & Results` -> `Test Processing (2)` -> filter chips (`All Tests`, `Assigned to Me`, `Pending`, `In Progress`, `Paused`, `STAT/Urgent`) -> `Start Test` / `Process` / `Complete`. | Single unified `Test Processing` queue showing both IPD/OPD & Core lab orders -> `Start` -> `QC Check` -> `Enter Results`. | 2–3 -> 2 |
| LAB TASK 11 | Laboratory Portal | Core `TestingResultsModule` checks `assertQcAllows` before Result Entry/Verification (`LAB-UAT-006` verified). **HOWEVER**, `ConnectedLabUI.openResultEntryModal` & `openResultVerificationModal` skip QC validation (`connected-lab-ui.js:728-870`)! | Route all connected `ORD-SH-*` tests through Core `TestingResultsModule` QC gate + show live inline `QC: Passed / Failed / Pending` pill beside `Enter Results`. | 2–3 -> 2 |
| LAB TASK 12 | Laboratory Portal | Testing & Results -> `Result Entry` tab -> `Enter Result` -> modal opens (`Measured Result Value *`, `Interpretation Flag`, `Entering Tech`, `Workflow Transition`, `Comment`). | Single Result Entry Drawer showing **Value + Locked Unit**, **Ref Range + Last Result (Delta)**, **Auto-computed Flag**, `Save Draft` / `Submit for Verification`. | 3 -> 2–3 |
| LAB TASK 13 | Laboratory Portal | Result entry with `Critical` triggers `App.playCriticalAlarm()`, increments unacknowledged banner (`Ack Crit` CTA in Connected table or `Review Alerts` in Dashboard/Communications), and requires read-back confirmation. | Auto-open `Critical Read-Back & MD Notify` prompt immediately upon Pathologist/MLS critical entry or verification. | 3 -> 2 |
| LAB TASK 14 | Laboratory Portal | Core `Result Verification` enforces `canVerifyResults` & preserves correction history (`corrHist=1` in `LAB-UAT-006`). **HOWEVER**, `ConnectedLabUI.openResultVerificationModal` (`connected-lab-ui.js:825-869`) hardcodes `const verifier = "Dr. Hannah Sterling, MD, FCAP";`, renders editable text field `#verifySignatory`, and lets ANY role (`LAB-2088` Phlebotomy!) verify & publish `ORD-SH-*`! | Enforce `canVerifyResults` in `ConnectedLabUI` + unify into 1 `Result Verification` view showing Sample+QC+Previous Delta+Attestation checkbox (unchecked) -> `Verify & Sign`. | 3 -> 2–3 |
| LAB TASK 15 | Laboratory Portal | After Pathologist verification sign-off in Core `TestingResultsModule`, post-signoff modal directly offers `View / Print / Download Signed PDF`; OR visit `Reports & Catalogue` -> `Laboratory Reports (1)` -> `View / Print` / `Download PDF` / `Doctor Report`. | Merge Core & Connected published reports into 1 table + keep post-signoff `Download Signed PDF` CTA. | 1–2 -> 1–2 |
| LAB TASK 16 | Laboratory Portal | Reports & Catalogue -> `Laboratory Reports` -> `All Patients` filter / `Multi-Test Combined Patient Report` or `Patients & Care` -> `View Reports & Info`. | Embed compact `Last 2 Prior Results` strip directly inside `Result Entry` & `Pathologist Verification` modal. | 3–4 -> 1 |
| LAB TASK 17 | Laboratory Portal | `Orders & Queue` -> `Appointments (2)` renders **4 separate creation buttons**: `Schedule Sample Collection`, `Walk-in Registration`, `Home Sample Collection`, `Care Program Appointment`! | 1 `+ New Appointment` button -> Pick `Type (Scheduled / Walk-In / Home / Care Program)` -> Show available non-conflicting bays -> Save. | 3–4 -> 2–3 |
| LAB TASK 18 | Laboratory Portal | Sidebar -> `Patients & Care` (`Patient Info 5`, `Care Programs 3`, `Request Clinical Data Access`, `View Reports & Info`) OR `#consent` (5 tabs, `Upload`, `Request`). | Show `Consent: Verified / Missing` pill + `Open Patient Summary` drawer inside active Order Workspace. | 2–3 -> 1–2 |
| LAB TASK 19 | Laboratory Portal | Reports & Catalogue -> Tab 3 `Test Catalogue (6)` -> Edit test details / pricing / ranges. | Separate Catalogue `Basic Info & Tube` vs `Reference Ranges & Billing` collapsible sections; restrict edit to Pathologist/Lab Admin. | 2–3 -> 2 |
| LAB TASK 20 | Laboratory Portal | Sidebar `Inventory & Billing` (`#operations`) -> Tab 1 `Inventory Requests (3 Low)` -> `New Request`, `Report Equipment Issue`, plus row `Request` buttons (`13` visible buttons, 3 filters). | Row `Request Restock` pre-fills item OR `+ New Lab Request` -> Choose Category -> Quantity/Issue -> Submit. | 2–3 -> 2 |
| LAB TASK 21 | Laboratory Portal | Sidebar -> `Messages & Alerts` (`#communications`) shows **5 overlapping sub-tabs**: `Doctor Chat (3)`, `Patient Comms (3)`, `Notifications (6)`, `Critical Results (2)`, `Clinical Alerts (2)` alongside contextual buttons (`Open Order Workspace`, `Send Result Notification`, `Request Sample Recollection`, `Clarify Test Orders`). | Merge to 3 clean tabs: `Alerts & Critical (Pinned)`, `Doctor Comms`, `Patient Comms` -> Click item opens Order directly. | 2–3 -> 2 |
| LAB TASK 22 | Laboratory Portal | `Reports & Catalogue` -> Tab 2 `Operational Reports` -> dropdown (`Daily Tests`, plus 8 other operational report presets) -> Date Range & Status filters -> `Export CSV Report`. | Keep As Is (add `Print / PDF` button alongside `Export CSV Report` for consistency with Clinical Reports). | 3 -> 2–3 |
| LAB TASK 23 | Laboratory Portal | Profile `#profilePillBtn` -> `My Duty Roster` (`#my-duty-roster`) OR Sidebar `Settings` (`Profile Settings`, `Leave & Holidays`, `Notification Preferences`, `Language`, `Change Password`, `Audit Log`, `Logout`). Note: `Barcode Printers & Report Formats` was REMOVED (`hasPrintersTab: false`). | Move `#toastContainer` to bottom-right so toasts never overlap `#profilePillBtn` / `#headerNotifBtn`; unify `Leave` link inside `My Duty Roster` + Profile menu. | 2–3 -> 2 |
| HR TASK 01 | HR & Payroll Portal | Login (Email/ID + Pass + OTP auto-filled) -> `#dashboard` displays Critical HR Alert banner (`Nurse Ama Darko - valid licence required` with `Review & Fix` / `Licence Desk`) + 4 KPI cards (`Active Staff`, `Pending HR Actions`, `Exceptions & Conflicts`, `Active Payroll Run`) + `Today's Priority HR Queue (13)` table with direct action buttons (`Renew Licence`, `Review Leave`, `Resolve`, `Fix`). | Keep As Is (Preserve actionable queue & critical HR banner pattern as gold standard for other portals). | 1–2 -> 1–2 |
| HR TASK 02 | HR & Payroll Portal | `Recruitment & Hiring` -> `Job Requisitions & Approvals` -> `+ Create Job Request` -> `Approve & Post`. | Keep 1 requisitions list; render stage-appropriate CTA: if `Pending Dept Approval` -> `Dept Manager Approve` (by `MGR-1001`); then -> `HR Approve & Post` (by `HR Admin/Exec`). | 3 -> 2–3 |
| HR TASK 03 | HR & Payroll Portal | `Recruitment & Hiring` -> `Candidate Pipeline` -> `Manage` / `Start Onboarding` CTA right on Offer-Accepted row. | Keep As Is. | 2–3 -> 2–3 |
| HR TASK 04 | HR & Payroll Portal | Staff Directory -> `Add Staff (Link Identity)` -> Option 2 Register First-Time Identity (or submit `identityRegistrationRequests` like `IDREQ-101` when unauthorized) -> multi-step onboarding wizard. | Check Existing MPI First (default Search) -> Only if Not Found allow `New Identity` -> Auto-adapt Compensation & Document Checklist to Role -> Save Draft / Complete. | 5–7 -> 4–5 |
| HR TASK 05 | HR & Payroll Portal | Staff Directory -> `Add Staff (Link Identity)` -> Option 1 Existing MPI lookup -> selects `MPI-GH-1009` -> auto-fills demographics & links `identityDocuments` -> complete local hospital employment/comp/bank. | Keep As Is. | 4–5 -> 4 |
| HR TASK 06 | HR & Payroll Portal | Sidebar -> `Staff Directory` (`#staff`) -> Search by `Staff ID, Name, or MPI ID` + Department `<select>` filter -> paginated rows (8/page) -> click `Inspect`. | Staff Directory (Search + Dept filter + compact ID/Dept/Status pills) -> Click `Inspect` (single row CTA) -> `Reset Search` button in Empty State. | 2–3 -> 2 |
| HR TASK 07 | HR & Payroll Portal | Click `Inspect` -> opens `#hrDrawerOverlay` Unified 8-tab Employee Drawer (`Overview & Employment`, `Contract`, `Licence & CPD (1)`, `Compensation`, `Payment Details`, `Documents (1)`, `Attendance & Leave (1)`, `Duty Roster (2)`). | Open Employee Drawer from ANY module (`Staff`, `Attendance`, `Leave`, `Licences`, `Payroll`) -> Edit directly in 8-tab contextual workspace. | 2 -> 1–2 |
| HR TASK 08 | HR & Payroll Portal | Either Sidebar `#employment` (1 table + Dept filter -> `Manage`) OR Employee Drawer -> `Contract` tab. | Staff Directory -> `Inspect` -> `Contract` -> `+ Revise Contract` (shows Current Contract top, Version History below). | 2–3 -> 2–3 |
| HR TASK 09 | HR & Payroll Portal | Either Sidebar `#documents` (Category filter + search -> `Preview` / `Download` / `Manage`) OR `Employee Drawer -> Documents (1)`. | Default `#documents` to `Document Verification Queue (Pending/Expiring)` across hospital, and keep per-employee checklist uploads inside `Employee Drawer -> Documents`. | 2–3 -> 2 |
| HR TASK 10 | HR & Payroll Portal | Sidebar -> `Licence & CPD Compliance 5` -> 6 status filter pills + search + top actions (`CPD Reconciliation Queue`, `Renewal Reminders`, `Sync Pharmacy Council CPD`, `Sync History`) -> `Inspect`. | Default tab filter to `Needs Attention (Expired / Due / Pending)` with `All (N)` tab second. | 2–3 -> 2 |
| HR TASK 11 | HR & Payroll Portal | Sidebar -> `Compensation & Salary` -> `+ New Effective-Dated Structure` / `Edit` -> picks 1 of 9 `COMP_MODELS` (`comp-ess-docs.js:9-19`). | Support exact formulas for all 9 `COMP_MODELS` in `computeCompensation` + normalize legacy labels + keep Compensation editing inside `Employee Drawer -> Compensation` (reducing standalone sidebar clutter). | 3 -> 3 |
| HR TASK 12 | HR & Payroll Portal | Employee Drawer -> `Payment Details` tab -> verify status -> Payroll checks `bankVerified` before Payment Instruction Export. | Keep As Is (Add optional `Missing TIN` badge beside `Bank Unverified` if required). | 2 -> 2 |
| HR TASK 13 | HR & Payroll Portal | Sidebar -> `Shift & Duty Roster 3` (`#rostering`) -> department-first list -> `Manage Roster` -> `Duty Roster` / `Schedule Generation` / `On-Call Schedule`. | `#rostering` -> Select Dept -> `Generate & Inspect Exceptions` -> `Submit for Review` -> `Final Publish Roster`. | 3–4 -> 3–4 |
| HR TASK 14 | HR & Payroll Portal | `#rostering` -> `Manage Roster` -> `Schedule Generation` / `Assign Shift` -> bulk pattern generation & conflict check. | Add `Bulk Assign Preview (Assigned vs Excluded Reasons: N On Leave, N Expired Licence)` modal before confirming. | 3–4 -> 3 |
| HR TASK 15 | HR & Payroll Portal | `#rostering` (`Shift & Duty Roster 3` sidebar badge) -> department table (`Understaffed / Conflicts` counters) -> `Manage Roster`. | Keep Dept-first summary + add compact `Coverage Matrix (Under-Covered First)` toggle inside `Manage Roster`. | 2 -> 2 |
| HR TASK 16 | HR & Payroll Portal | `#rostering` -> `Manage Roster` -> Understaffed slot -> `Find Replacement` -> filters qualified staff with valid licence, rest OK, and no double-shift. | Understaffed Slot -> `Find Replacement` -> If 0 matches -> show `1. Expand to Adjacent Eligible Wards` / `2. Flag Urgent Locum / Escalate`. | 3 -> 2–3 |
| HR TASK 17 | HR & Payroll Portal | `My Duty Roster` -> `Request Shift Swap` works on employee side (`audit_deep_cross.js`: `hrMyRoster.hasRequestSwap=true`), **HOWEVER** HR Admin `#rostering` lacks a dedicated `Shift Swap Approvals` tab/queue (`hasShiftSwapTab: false` in `audit_hr_hf_out.json`). | Employee `My Duty Roster -> Request Swap` -> Partner Accept -> Appears inside HR/Manager `#rostering -> Swap Requests (N)` badge (with conflict check) -> Approve/Reject. | 3–4 -> 2–3 |
| HR TASK 18 | HR & Payroll Portal | Background `saveConstraints` exists in JS, **but visible `Scheduling Rules` tab was removed from `#rostering` AND `Settings -> HR & Payroll Defaults` has NO editable constraint controls (`hasEditableConstraintsInSettings: false`)**! | Add compact `Roster Scheduling Policies (Admin Only)` section inside **Settings -> HR & Payroll Defaults** (`Plain English labels`: `Minimum Rest Between Shifts`, `Max Weekly Hours` — no Tier 1/2/3 jargon). | N/A (unreachable via UI) -> 3 |
| HR TASK 19 | HR & Payroll Portal | Sidebar -> `Attendance Management 2` -> opens directly onto **`Attendance Exceptions 2`** tab with `Approve & Resolve`, alongside `Attendance Records`, `Productivity`, and `Manual Attendance Entry`. | Keep As Is (Reuse Exception-First pattern across Payroll & Licences). | 2 -> 1–2 |
| HR TASK 20 | HR & Payroll Portal | Sidebar -> `Leave Management 3` -> `Leave Requests 3` -> `Review` -> unified Leave Review drawer displays Balance, Peer Dept Leave Overlaps, AND Rostered Shift Staffing Impact (`Approve` / `Reject`). | Keep As Is (Model pattern for consolidated contextual review). | 2–3 -> 2 |
| HR TASK 21 | HR & Payroll Portal | `Leave Management` -> `My Leave` tab -> Apply -> HR Admin is strictly blocked from approving own leave (`selfApproveBlocked=true`). | Link `My Leave` prominently in `Profile / ESS -> HR Requests & Leave` (keep shortcut badge if needed). | 3 -> 2–3 |
| HR TASK 22 | HR & Payroll Portal | Sidebar -> `Payroll Management` (`#payroll`) -> `New Payroll Run` or `Bulk Payroll Workspace (Manual)` -> buttons: `Import CSV`, `Save Draft`, `Calculate All`, `Exceptions Only (0)`, `Review / Edit`, `Proceed to Review ->`, plus `Prototype Deduction Rules` & `⋮ More Actions`. | Fix `computeCompensation` for all 9 models + flag **`Gross Pay = GHS 0.00`** automatically inside `Exceptions Only`! | 3–5 -> 3–4 |
| HR TASK 23 | HR & Payroll Portal | `Bulk Payroll Workspace` -> paginated table (`Previous` / `Next`) + `Search Employee ID or Name` + Dept `<select>` + `Calculate All` + `Exceptions Only (N)`. | Pin `Exceptions First (Missing Bank / Zero Gross / Unverified)` badge at top of Bulk Payroll Workspace. | 3–4 -> 3 |
| HR TASK 24 | HR & Payroll Portal | `Payroll Runs` -> Submit for Approval (`Pending Approval`) -> Approver (`canApprovePayroll`) clicks Approve -> Finalizer (`canFinalizePayroll`) clicks Finalize -> locks snapshot & generates payslips. | Keep As Is (highlight Maker vs Checker rule clearly if same admin clicks both in prototype). | 3 -> 2–3 |
| HR TASK 25 | HR & Payroll Portal | Not implemented in `#payroll`. | Inside Finalized Run row/employee -> `Create Adjustment Run` -> Enter Delta (+/- Bonus, Overtime, Deduction, Reason) -> Independent Approval & Finalize -> Links `parentRunId`. | N/A -> 3–4 |
| HR TASK 26 | HR & Payroll Portal | Upon `finalizeRun`, `PayrollModule` auto-switches to `#payroll -> Payslips` tab (`payroll.js:953`) showing generated `%PDF-1.4` payslip actions. | Keep As Is. | 1–2 after finalize -> 1–2 |
| HR TASK 27 | HR & Payroll Portal | Sidebar -> `Employee Self-Service` (`#ess`) -> 5 inline tabs (`Profile & Compensation`, `My Attendance & Check-In`, `My Roster & Shift Swaps`, `My Payslips & Licences`, `HR Requests & Leave`). | Point `ESS -> My Roster & Shift Swaps` to share the exact unified `MyDutyRoster` renderer. | 2–3 -> 2 |
| HR TASK 28 | HR & Payroll Portal | Sidebar -> `Exit & Clearance` -> 2 tabs (`Resignation List 3`, `Clearance & Handover 3`) -> `Manage` -> checklist & final exit. | Keep As Is (surface `"Upcoming Shifts After LWD: N"` count inside Clearance checklist). | 2–3 -> 2–3 |
| HR TASK 29 | HR & Payroll Portal | Sidebar -> `Reports & Analytics` (`#reports`) -> `<select>` category (`1. Payroll Summary`, `2. Attendance Report`, `3. Licence Compliance Report`, `4. Roster Conflict Report`) + Dept + Employee filters -> `Print`, `Export CSV`, `Download PDF`. | Keep consistent `#reports` screen -> add `5. HR Headcount & Turnover`, `6. Recruitment Pipeline Summary` + add `Export Excel (.xls/.xlsx)` button. | 3 -> 3 |
| HR TASK 30 | HR & Payroll Portal | Profile Pill -> `Administrator Profile`, `My Duty Roster` (`#my-duty-roster`), `Activity & Audit History`, `Portal Preferences`, `Change Password`, `Sign Out` -> Sidebar `Settings` shares the same 5 tabs. | Keep As Is (+ add `Scheduling Constraints` section in `HR & Payroll Defaults` for `HR TASK 18`). | 2 -> 2 |
| MD TASK 01 | Medical Director Portal | Mandatory Password + 6-digit OTP MFA -> `#dashboard` shows `CRITICAL PATIENT SAFETY ALERT (2)` top banner (`Open Incident & CAPA`, `View All Critical Alerts (2)`), actionable queue cards (`Pending Action: Yes (3 Approvals)`, `Review CAPA`, `Review Access`, `Review Policy`, `Publish`), plus bottom KPIs. | Keep Dashboard layout as is; enlarge base font (`14px`) & primary action buttons (`>=36px`). | 3 (MFA login) + 1 action -> 1–2 |
| MD TASK 02 | Medical Director Portal | Sidebar -> `Clinical Approvals 3` -> `Care Plans 1` -> `Open Workspace` -> review full justification + digital signature checkbox + >=8-char reason on Reject/Revision. | Keep As Is (+ add `Clear Filters` CTA to empty state). | 3 -> 3 |
| MD TASK 03 | Medical Director Portal | `Clinical Approvals` -> `High-Risk Medications 1` -> `Open Workspace` -> inspect justification & safety checks -> Approve or Request Revision. | Keep As Is (highlight `Incomplete Fields / Missing Lab` badge at top if optional supporting data missing). | 3 -> 3 |
| MD TASK 04 | Medical Director Portal | `Clinical Approvals` -> `Clinical Workflows 1` -> `Open Workspace` -> review version/changes -> Approve / Reject. | Keep As Is (Add compact `Version Diff / Prior Version` expandable strip if revision exists). | 3 -> 3 |
| MD TASK 05 | Medical Director Portal | Sidebar -> `Protocols & Guidelines 1` -> 4 tabs (`SOPs`, `Clinical Protocols`, `Version Approvals 2`, `Published Guidelines 1`) -> `Review Policy` -> Approve -> Publish. | 2 clean lifecycle tabs (`Pending Approval (2)`, `Published & Archive`) with `All / SOP / Protocol` type filter -> `Review & Publish` in 1 drawer. | 3–4 -> 2–3 |
| MD TASK 06 | Medical Director Portal | Sidebar -> `Clinical Audits 1` -> `Audit Reports 3` -> open audit drawer -> inline `+ Create Follow-Up` pre-populates finding ID, keeping source audit strictly read-only (`Follow-up Actions 1 Overdue` tab tracks closure separately). | Keep inline `+ Create Follow-up` inside Audit drawer & finding rows; remove duplicate top-bar `Follow-up Actions (2)` pill mirroring tab. | 2–3 -> 2 |
| MD TASK 07 | Medical Director Portal | Sidebar -> `Exceptional Access 2` -> `Pending Dual Approval 2` -> `Review Request` -> shows Privacy Safeguard notice, requester, patient scope, reason, expiry -> 1st Approval keeps `Pending 2nd Approval` until distinct 2nd approver (`MDIR-002`) completes approval. | Keep As Is (Do NOT weaken dual-approval or combine into 1 click). | 3 -> 3 |
| MD TASK 08 | Medical Director Portal | Sidebar -> `Incidents & CAPA 3` -> `Incident Review 3` -> `Open Investigation` -> shows immutable incident summary & timeline. | Keep As Is. | 2–3 -> 2 |
| MD TASK 09 | Medical Director Portal | `Incidents & CAPA` -> tabs `Incident Review 3`, `Root Cause Analysis`, `CAPA Approvals 1` -> `Open Investigation` jumps through RCA & CAPA approval steps. | Keep unified `Open Investigation` stepper (`1. Incident Summary -> 2. RCA -> 3. CAPA Approval & Tracking -> 4. Closure`), keeping `Overdue CAPA` filter pill prominent. | 3 -> 2–3 |
| MD TASK 10 | Medical Director Portal | Sidebar -> `Department Oversight` -> `Needs Attention Only` toggle button + `Review` CTA on 9 department rows. | Keep As Is (default sort troubled/`Needs Attention` departments at top of list). | 1–2 -> 1 |
| MD TASK 11 | Medical Director Portal | Sidebar -> `Quality Improvement` -> 3 tabs (`Improvement Plans 3`, `KPI Tracking 6`, `Outcomes 2`) -> `Open Plan`. | Keep As Is. | 2 -> 2 |
| MD TASK 12 | Medical Director Portal | Sidebar -> `Governance Reports` -> choose `1. Clinical KPI Report` / `2. Patient Safety Report` / `3. Accreditation Report` + Department `<select>` -> `Print Report`, `Export CSV`, `Download PDF`. | Keep As Is. | 2–3 -> 2–3 |
| MD TASK 13 | Medical Director Portal | Profile `#profilePillBtn` -> `My Duty Roster` (`#my-duty-roster`) -> displays `MDIR-001` published executive duties, `Schedule Alerts (1 Unread)`, `Department Oversight` quick jump, Table/Calendar view, `Request Shift Swap`, & Back button (`Back to Governance Reports`). | Keep As Is (Harmonize common Profile Menu links across all 4 portals per Section 35). | 2 -> 2 |

---

## Section I — Portal-Wise Ideal User Experience & Qualitative Simplicity Scores (Sections 27, 29, 31, 33, 62–65)

### 1. Qualitative Reviewer Simplicity Scorecard (1 = Poor .. 5 = Very Simple)

| Dimension | Nurse Portal | Laboratory Portal | HR & Payroll Portal | Medical Director Portal |
|---|---:|---:|---:|---:|
| Discoverability | 2 | 3 | 3 | 4 |
| Navigation Simplicity | 2 | 3 | 3 | 4 |
| Form Simplicity | 2 | 3 | 3 | 4 |
| Dashboard Usefulness | 3 | 3 | 4 | 4 |
| Status Clarity | 4 | 4 | 4 | 5 |
| Daily Task Efficiency | 2 | 3 | 4 | 4 |
| Error Recovery | 3 | 3 | 4 | 4 |
| Context Preservation | 4 | 3 | 4 | 4 |
| High-Volume Usability | 3 | 4 | 5 | 4 |
| Role-Specific Action Clarity | 3 | 2 | 4 | 5 |
| Clinical / Operational Safety Presentation | 2 | 2 | 3 | 5 |
| Consistency | 3 | 3 | 4 | 4 |
| **Average Reviewer Score** | **2.75 / 5** | **3.00 / 5** | **3.75 / 5** | **4.25 / 5** |

### 2. Most Complex vs Simplest Existing Modules (Sections 63–64)

- **Most Complex Modules Requiring Priority Simplification:**
  1. **Nurse `#tasks-inpatient` (97 visible buttons) & `#clinical-care` (13-field vitals + hidden eMAR):** High daily frequency across every shift; exposes tired nurses to mis-clicks, hidden medication rounds, and fabricated blank vitals (`70.5 kg`).
  2. **Laboratory `ConnectedLabUI` Dual Pipeline (`#orders-queue`, `#testing-results`):** Two stacked tables per screen plus bypassed QC/Pathologist gates create wrong-table misses and critical P0 release risk.
  3. **Nurse Shift Handover & Sample Collect Modals:** Pre-checked safety checkboxes (`#ackCheck*`, `#nurseIdCheck*`, `#opdIdCheck*`) convert mandatory clinical checks into zero-effort clicks.
  4. **HR Compensation Models & Missing Supplementary Payroll Run:** 5 of 9 models silently return GHS 0, and finalized runs lack post-finalization correction.
- **Simplest Existing Modules to Preserve & Reuse as Patterns:**
  1. **Medical Director Portal Overall (`#approvals`, `#audits`, `#departments`, `#quality`, `#reports`):** Disciplined action buttons (`4–11` buttons/page), zero-denominator `N/A` safety, inline audit follow-up, clean `Needs Attention Only` filter.
  2. **HR `Attendance Management` (`Exceptions 2` default) & `Leave Review` Drawer:** Exception-first triage and contextual Balance + Peer Overlap + Shift Impact inside 1 drawer.
  3. **Laboratory `#samples` 4-Tab Redesign & `Operational Reports`:** Merged `Receiving & Verification` with removed `Phlebotomy Labels` tab and clean stage sub-pills.
  4. **Cross-Portal `My Duty Roster` (`#my-duty-roster`):** Auto-bound Employee ID, draft exclusion, clear roster-vs-attendance notice, and context-preserving Back link.

### 3. Ideal Daily Journeys (Section 65)

- **Nurse Ideal Daily Journey:** Lock/Verify Nurse ID -> Dashboard (`Shift Strip: 07:00–15:30 · Ward 2 · Charge Nurse`, `My Assigned Patients`, Critical Banner) -> Review Incoming Handover (unchecked acks, scoped to my patients) -> Unified Today's Priority Queue (`Overdue` -> `Vitals` [6 core fields] -> `Ward Med Round` [single-dose 5-Rights] -> `Lab Collect & Dispatch` [unchecked 2-ID]) -> Non-blocking Alerts & Notes -> Outgoing Handover -> End Shift Summary & Session Clear Sign Out.
- **Laboratory Ideal Daily Journey:** Authenticated Role Login -> Role-Filtered Priority Queue (`Phlebotomy`: OPD Collect & IPD Receive/Verify inside unified `#samples`; `MLS`: Processing -> active L1/L2 QC -> Result Entry with locked units & prior delta; `Pathologist`: Critical Read-Back & Authorized Verification) -> Immediate Post-Signoff Signed PDF -> Unified Published Reports.
- **HR & Payroll Ideal Daily Journey:** Dashboard Critical Licence & Priority HR Queue -> Recruitment (2-stage Dept -> HR) -> Existing/New MPI Onboarding inside Staff Directory -> Unified 8-tab Employee Drawer -> Exception-first Attendance & Single-Drawer Leave Approval -> Dept-first Rostering + Swap Queue -> Bulk Payroll (`9` working models + `Exceptions Only` highlighting GHS 0 / missing bank) -> Independent Approval & Finalize -> Supplementary Adjustment Run when needed.
- **Medical Director Ideal Daily Journey:** Mandatory OTP MFA -> Governance Dashboard (Critical Patient Safety Alerts + `Pending Action: Yes`) -> Clinical Approvals Workspace -> Versioned SOP Publish -> Audits (inline Follow-up) -> Incidents (Summary -> RCA -> CAPA != Closure) -> `Needs Attention Only` Department Oversight -> QIP & Approved-Only Governance PDFs.

---

## Section J — Prioritized Correction Backlog (Exact Section 70 Implementation Format)

### CHG-NUR-05 / CHG-NUR-10 / CHG-LAB-03 — [P0] Safety Improvement / Functional Defect

- **CHANGE ID:** CHG-NUR-05 / CHG-NUR-10 / CHG-LAB-03
- **PORTAL:** Nurse Portal & Laboratory Portal
- **MODULE:** Sample Collection (`NurseLabFlow`, `ConnectedLabUI`) & Shift Handover (`ShiftHandoverModule`)
- **CURRENT PROBLEM:** Patient 2-identifier (`#nurseIdCheckName`, `#nurseIdCheckDob`, `#nurseFastingCheck`, `#opdIdCheckName`, `#opdIdCheckDob`, `#opdConsentCheck`) and Incoming Handover acknowledgement (`#ackCheckPatients`, `#ackCheckCritical`, `#ackCheckTasks`) checkboxes render PRE-CHECKED (`checked`) in DOM by default.
- **ACTUAL USER IMPACT:** Clinicians can submit specimen draws or accept shift responsibility in 1 click without performing verbal/wristband verification.
- **OBSERVED OR POTENTIAL RISK:** Patient Safety — Critical Risk, High Likelihood: Wrong Blood in Tube (WBIT) or unreviewed critical ward patient handover.
- **CURRENT WORKFLOW:** Open Collect / Handover -> checkboxes already ticked -> click Confirm/Accept.
- **PROPOSED WORKFLOW:** Open Collect / Handover -> checkboxes start UNCHECKED -> clinician explicitly verifies & ticks each check -> submit enabled/validated.
- **EXACT UI CHANGE:** Remove `checked` HTML attribute from `#nurseIdCheckName`, `#nurseIdCheckDob`, `#nurseFastingCheck` ([nurse-lab-flow.js:605-618](file:///s:/medora/nurse-portal/js/nurse-lab-flow.js#L605-L618)), `#opdIdCheckName`, `#opdIdCheckDob`, `#opdConsentCheck` ([connected-lab-ui.js:449-456](file:///s:/medora/laboratory-portal/js/connected-lab-ui.js)), and `#ackCheckPatients`, `#ackCheckCritical`, `#ackCheckTasks` ([shift-handover.js:1479-1481](file:///s:/medora/nurse-portal/js/shift-handover.js#L1479-L1481)); scope Incoming Handover checklist to logged-in split nurse's `patientIds`.
- **FUNCTIONALITY TO PRESERVE:** All collection barcode generation, fasting requirements, consent checks, split-receiver completion wait.
- **SAFETY CONTROLS TO PRESERVE:** Mandatory 2-ID verification, split-nurse isolation, Charge Nurse sign-off.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `nurse-portal/js/nurse-lab-flow.js`, `nurse-portal/js/shift-handover.js`, `laboratory-portal/js/connected-lab-ui.js`
- **ACCEPTANCE CRITERIA:** All 9 safety checkboxes render `.checked === false` on modal/panel open; clicking Submit without checking displays clear validation error; Nurse A cannot accept Nurse B's split handover patients.
- **REQUIRED RETEST:** Verify collect/handover blocked until checked; verify split handover requires both Nurse A & Nurse B acceptance.
- **PRIORITY:** P0
- **DECISION REQUIRED:** No (Approved patient safety requirement)

### CHG-LAB-01 / CHG-LAB-02 — [P0] Safety Improvement / Functional Defect / Remove Duplicate Presentation

- **CHANGE ID:** CHG-LAB-01 / CHG-LAB-02
- **PORTAL:** Laboratory Portal
- **MODULE:** ConnectedLabUI (`connected-lab-ui.js`), `OrdersSamplesModule`, `TestingResultsModule`
- **CURRENT PROBLEM:** 1) `ConnectedLabUI` bypasses `canVerifyResults` and QC Pass gates (`openResultVerificationModal` hardcodes Dr. Sterling & lets Phlebotomy Tech verify/publish `ORD-SH-*`); 2) Renders duplicate tables (`tablesCount=2`) stacked on `#orders-queue`, `#testing-results`, `#reports-catalogue`.
- **ACTUAL USER IMPACT:** Phlebotomy Tech sees `Verify & Publish` buttons and can release un-QC'd results under Pathologist name; staff must watch two separate tables under 100-order rush.
- **OBSERVED OR POTENTIAL RISK:** Patient Safety — Critical Risk, High Likelihood: Unauthorized diagnostic release without Pathologist review or passing L1/L2 QC.
- **CURRENT WORKFLOW:** `#orders-queue` shows 2 stacked tables; Phleb sees `Verify & Publish` on `ORD-SH-*`; Pathologist verification lacks QC gate on connected orders.
- **PROPOSED WORKFLOW:** Render ONE unified Orders / Testing / Reports table with `IPD Nurse` vs `OPD Lab` source badge; enforce `Auth.getCurrentUser().canVerifyResults` and active `QC Passed` gate across ALL orders (`ORD-SH-*` & `ORD-2026-*`), and lock `#verifySignatory` to authenticated Pathologist.
- **EXACT UI CHANGE:** Add role-capability checks (`canVerifyResults`, `canEnterResults`, `canProcessTests`) + `assertQcAllows` inside `ConnectedLabUI`; merge `#connectedOrdersHost` / Connected testing & report rows into single unified tables; make `#entryTechName` and `#verifySignatory` read-only.
- **FUNCTIONALITY TO PRESERVE:** Real-time IPD/OPD synchronization across `medora_shared_lab_orders_v1`, OPD direct collect without Nurse, IPD Nurse-to-Lab chain, continuous 10-step `OrderWorkspace`.
- **SAFETY CONTROLS TO PRESERVE:** Strict Pathologist-only verification (`LAB-2001`), L1/L2 QC gating, Phlebotomy restriction.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `laboratory-portal/js/connected-lab-ui.js`, `laboratory-portal/js/orders-samples.js`, `laboratory-portal/js/testing-results.js`
- **ACCEPTANCE CRITERIA:** Zero `Verify & Publish` buttons visible/callable for `LAB-2088` or `LAB-2042`; `Result Entry` blocked if QC is `Failed` or `Not Started`; single unified table per page (`tablesCount === 1`).
- **REQUIRED RETEST:** Run `LAB-2088` Phleb -> `LAB-2042` MLS -> `LAB-2001` Pathologist E2E chain on both `ORD-SH-*` and `ORD-2026-*` orders.
- **PRIORITY:** P0
- **DECISION REQUIRED:** No

### CHG-LAB-04 — [P0] Safety Improvement / Functional Defect

- **CHANGE ID:** CHG-LAB-04
- **PORTAL:** Laboratory Portal
- **MODULE:** Sample Management (`orders-samples.js`)
- **CURRENT PROBLEM:** Core `OrdersSamplesModule.moveSampleToTesting()` and `markSampleReceived()` must enforce method-level guards so `Rejected` specimens can never be transitioned to `Received`/`Testing` and already-`Received` samples cannot be double-received (`LAB-UAT-005`).
- **ACTUAL USER IMPACT:** Prevents accidental reactivation of hemolyzed/QNS rejected specimens under rush or stale UI.
- **OBSERVED OR POTENTIAL RISK:** Patient Safety — Critical Risk, Low Likelihood.
- **CURRENT WORKFLOW:** UI hides `Send to Processing` on rejected rows, but method-level check missing in `moveSampleToTesting()`.
- **PROPOSED WORKFLOW:** Hard-block `status === "Rejected"` inside `moveSampleToTesting()` and `markSampleReceived()` with clear guidance referencing the `-RE` replacement barcode.
- **EXACT UI CHANGE:** Guard `if (sample.status === "Rejected")` at entry of `moveSampleToTesting` and `markSampleReceived` in `orders-samples.js`; block duplicate receive (`status === "Received"`).
- **FUNCTIONALITY TO PRESERVE:** Rejection & Recollection queue, replacement specimen creation (`-RE1`), chain of custody.
- **SAFETY CONTROLS TO PRESERVE:** Immutable rejected specimen state.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `laboratory-portal/js/orders-samples.js`
- **ACCEPTANCE CRITERIA:** Calling `moveSampleToTesting(rejectedId)` returns `false` and shows `"Specimen Rejected — Recollect required"`; status stays `"Rejected"`.
- **REQUIRED RETEST:** Reject sample -> verify blocked from testing -> collect replacement `-RE1` -> verify accepted cleanly.
- **PRIORITY:** P0
- **DECISION REQUIRED:** No

### CHG-NUR-07 — [P0] Safety Improvement / Form Simplification

- **CHANGE ID:** CHG-NUR-07
- **PORTAL:** Nurse Portal
- **MODULE:** Clinical Care — Record Vitals (`clinical.js`)
- **CURRENT PROBLEM:** `handleSaveVitals()` ([clinical.js:874-881](file:///s:/medora/nurse-portal/js/clinical.js#L874-L881)) silently inserts hardcoded `glucose=105`, `height=172`, `weight=70.5`, `bmi="23.8"` when optional inputs are left blank, and displays 13 inputs + duplicate Escalate buttons.
- **ACTUAL USER IMPACT:** Fabricates clinical measurements onto patient charts (`70.5 kg`, `105 mg/dL`) when nurse only checked BP/HR/Temp/SpO2.
- **OBSERVED OR POTENTIAL RISK:** Patient Safety — Critical Risk, High Likelihood: False weight/glucose affecting clinical dosing.
- **CURRENT WORKFLOW:** 13 always-visible fields -> leave weight/glucose blank -> system commits `70.5 kg` / `105`.
- **PROPOSED WORKFLOW:** Show 6 core vitals first (`BP, HR, SpO2, Temp, RR, Pain`) + collapsible `+ Glucose & Anthropometrics` saving `null` (`"—"`) when left blank + 1 clear `Escalate Emergency` button.
- **EXACT UI CHANGE:** Set blank optional vitals to `null` instead of `105`/`172`/`70.5`/`"23.8"` in `clinical.js`; collapse optional fields behind toggle; remove duplicate `Escalate to Doctor` button next to `Escalate Patient Now`.
- **FUNCTIONALITY TO PRESERVE:** Physiologic bounds (`systolic 40..300`), critical alert escalation, draft save, vitals trend chart.
- **SAFETY CONTROLS TO PRESERVE:** Never fabricate unmeasured clinical values.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `nurse-portal/js/clinical.js`
- **ACCEPTANCE CRITERIA:** Submitting core vitals only saves `weight: null, height: null, glucose: null`; negative/impossible BP blocked.
- **REQUIRED RETEST:** Record BP/HR/SpO2/Temp/RR leaving Weight/Glucose blank -> verify chart shows `"—"` rather than `70.5 kg / 105`.
- **PRIORITY:** P0
- **DECISION REQUIRED:** No

### CHG-HR-05 / CHG-HR-09 — [P0] Functional Defect / Financial Safety

- **CHANGE ID:** CHG-HR-05 / CHG-HR-09
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Compensation & Payroll (`data.js`, `payroll.js`)
- **CURRENT PROBLEM:** `DataStore.computeCompensation()` ([data.js:1444-1454](file:///s:/medora/hr-payroll-portal/js/data.js#L1444-L1454)) omits 5 of 9 advertised UI `COMP_MODELS` (`Fixed Monthly Salary`, `Per-Procedure Fee`, `Fixed Retainer`, `Revenue Sharing`, `Combination Compensation`), silently returning `grossPay = 0` during `Calculate All`.
- **ACTUAL USER IMPACT:** Employees on 5 of 9 compensation models receive GHS 0.00 base earnings in payroll.
- **OBSERVED OR POTENTIAL RISK:** Financial Risk — Critical Risk, High Likelihood.
- **CURRENT WORKFLOW:** Select 1 of 9 models in UI -> run Payroll `Calculate All` -> 5 model strings compute `0`.
- **PROPOSED WORKFLOW:** Implement explicit calculation branches & dynamic form fields for all 9 `COMP_MODELS`, flag `grossPay === 0` for active salaried/contract staff inside `Exceptions Only`, and dynamically hide irrelevant inputs per selected model.
- **EXACT UI CHANGE:** Update `computeCompensation()` in `data.js` to calculate all 9 `COMP_MODELS` (`Fixed Monthly Salary`, `Fixed Retainer`, `Per-Procedure Fee`, `Revenue Sharing`, `Combination Compensation`); surface `Gross = 0` inside `PayrollModule` exceptions count.
- **FUNCTIONALITY TO PRESERVE:** Non-negative clamping (`clampPos`), effective-dated compensation history, immutable finalized payroll runs.
- **SAFETY CONTROLS TO PRESERVE:** Zero negative pay & automatic approval invalidation on edit.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `hr-payroll-portal/js/data.js`, `hr-payroll-portal/js/comp-ess-docs.js`, `hr-payroll-portal/js/payroll.js`
- **ACCEPTANCE CRITERIA:** All 9 `COMP_MODELS` produce accurate non-zero grossPay when configured with sample inputs across 1,000-staff bulk run.
- **REQUIRED RETEST:** Test `computeCompensation` across all 9 models + run 1,000-employee bulk calculation.
- **PRIORITY:** P0
- **DECISION REQUIRED:** Yes — Confirm exact policy formula for `Revenue Sharing` (% * billedRevenue) & `Fixed Retainer`.

### CHG-NUR-01 / CHG-NUR-02 — [P1] Safety Improvement / Workflow Simplification

- **CHANGE ID:** CHG-NUR-01 / CHG-NUR-02
- **PORTAL:** Nurse Portal
- **MODULE:** Auth / Dashboard (`auth.js`, `dashboard.js`)
- **CURRENT PROBLEM:** 1) Nurse Sign Out leaves `sessionStorage` `"authenticated"` active and has no End-Shift Checklist; 2) Dashboard shows 0 nurse-assigned filter (`assignedToSarahInSeed=0`) and omits reporting supervisor on shift bar.
- **ACTUAL USER IMPACT:** Shared ward terminals stay open after Sign Out; arriving nurses see all ward patients without clear personal assignment.
- **OBSERVED OR POTENTIAL RISK:** Privacy & Operational Risk — High Risk, High Likelihood.
- **CURRENT WORKFLOW:** Portal opens directly; Dashboard shows 12 ward patients; Sign Out keeps `sessionStorage` authenticated.
- **PROPOSED WORKFLOW:** Dashboard shows concise Shift Strip (`Day Shift 07:00–15:30 · Ward 2 · Charge Nurse: Preeti Desai`) + `My Assigned Patients` filter ON by default + `Sign Out / End Shift` displays non-blocking unfinished-task summary and clears `sessionStorage` to prototype Lock/Login view.
- **EXACT UI CHANGE:** Seed `assignedNurseId: "NUR-1024"` on Sarah's primary caseload + add `My Patients / All Ward` toggle on Dashboard; add End-Shift non-blocking summary & actual `sessionStorage` clear + lock card inside `nurse-portal/js/auth.js`.
- **FUNCTIONALITY TO PRESERVE:** Zero-blocking emergency workstation departure; immediate `Urgent/Overdue` queue visibility.
- **SAFETY CONTROLS TO PRESERVE:** Session clear on logout; clear nurse caseload accountability.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `nurse-portal/js/auth.js`, `nurse-portal/js/dashboard.js`, `nurse-portal/js/data.js`
- **ACCEPTANCE CRITERIA:** After Sign Out, `sessionStorage.getItem("authenticated")` is null and Lock/Login screen renders; Dashboard default filter displays Sarah's assigned subset with supervisor name.
- **REQUIRED RETEST:** Verify arrival workflow (`NURSE TASK 01`) & logout cleanup (`NURSE TASK 22`).
- **PRIORITY:** P1
- **DECISION REQUIRED:** Yes — Confirm whether prototype Nurse Portal requires PIN/role switcher on shared terminal.

### CHG-NUR-03 / CHG-NUR-08 — [P1] Workflow Simplification / Contextual Action

- **CHANGE ID:** CHG-NUR-03 / CHG-NUR-08
- **PORTAL:** Nurse Portal
- **MODULE:** Tasks & Inpatient (`tasks.js`) & Clinical Care (`clinical.js`)
- **CURRENT PROBLEM:** 1) `#tasks-inpatient` renders `97` simultaneous buttons (3 inline `Exception:` buttons per row); 2) eMAR (`Ward Med Round`) is buried inside `Clinical Care` Tab 2 rather than discoverable in Sidebar/Quick Actions; 3) `Administer` modal renders 33 controls simultaneously.
- **ACTUAL USER IMPACT:** Visual clutter, mis-clicks on inline exception buttons, and poor discoverability of Medication Administration (`eMAR`) for newly hired nurses.
- **OBSERVED OR POTENTIAL RISK:** Usability & Medication Delay — High Risk, High Likelihood.
- **CURRENT WORKFLOW:** Open Tasks (97 buttons); search for Medications under `Clinical Care -> Ward Med Round`.
- **PROPOSED WORKFLOW:** Reduce row actions in `#tasks-inpatient` to 1 Primary CTA + 1 `⋮ More` menu (Notes, Exception, Hand Over); add `Ward Med Round (eMAR)` quick link under `Clinical Care` / Dashboard badge; conditionally display ONLY matching dropdown (`Side Effects` / `Hold` / `Missed` / `Refused`) inside `Administer` modal.
- **EXACT UI CHANGE:** Collapse row-level exception buttons into 1 `Record Exception` modal/menu inside `tasks.js`; add `#clinical-care/medications` direct sidebar sub-entry or Dashboard header CTA (`Ward Med Round`) and conditionally toggle outcome pickers in `clinical.js`.
- **FUNCTIONALITY TO PRESERVE:** All 3 exception reasons, Doctor Orders tab, unchecked 5-Rights & allergy gates.
- **SAFETY CONTROLS TO PRESERVE:** Never permit bulk/auto MAR; keep single-dose review mandatory.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `nurse-portal/js/tasks.js`, `nurse-portal/js/clinical.js`, `nurse-portal/index.html`
- **ACCEPTANCE CRITERIA:** Visible buttons on `#tasks-inpatient` drop from `97` to `<=25`; `Administer` modal displays only 1 outcome picker at a time; `#medications` opens Ward Med Round directly.
- **REQUIRED RETEST:** Verify exception recording (`NURSE TASK 02/08`) and single-dose MAR (`NURSE TASK 07`).
- **PRIORITY:** P1
- **DECISION REQUIRED:** No

### CHG-NUR-09 / CHG-NUR-13 / CHG-NUR-04 — [P1] Workflow Simplification / Functional Defect / Minor UI Improvement

- **CHANGE ID:** CHG-NUR-09 / CHG-NUR-13 / CHG-NUR-04
- **PORTAL:** Nurse Portal
- **MODULE:** Lab Orders (`nurse-lab-flow.js`), Discharge (`Going Home`), Search (`app.js`), Single-Hospital cleanup (`data.js`)
- **CURRENT PROBLEM:** 1) `#medication-laboratory` top toolbar shows developer simulation buttons (`Simulate Doctor Order`, `Open Lab Portal`, `Lab Staff Profile`) beside clinical controls + duplicates `Lab Collection Tasks` & `Pending Collection` tabs; 2) `Going Home (Discharge)` shows contradictory counters (`5 Pending Clinical Item(s)` vs `7 of 8 Checks Done`); 3) Global Search shows `Dr. Sneha Shah (undefined)` and `data.js` still carries `"Medora Medical Center"` seed strings.
- **ACTUAL USER IMPACT:** New nurses get confused by developer shortcuts, `(undefined)` metadata, contradictory discharge math, and lingering secondary hospital text.
- **OBSERVED OR POTENTIAL RISK:** Human Error & Confusion — High Risk, Medium Likelihood.
- **CURRENT WORKFLOW:** 5 buttons on Lab Orders toolbar; search displays `(undefined)`; Discharge summary counter conflicts.
- **PROPOSED WORKFLOW:** Tuck `Simulate Doctor Order / Open Lab Portal` into subtle Prototype Demo pill; combine `Lab Collection Tasks` + `Pending Collection`; align Discharge pending item counter; fix missing appointment type string (`|| ""`) in Global Search; normalize `"Medora Medical Center"` & Help guide text to `"City General Hospital"`.
- **EXACT UI CHANGE:** Edit `nurse-lab-flow.js`, `patients.js` (Discharge counter), `app.js:240,721` (search `(undefined)` & help copy), and `data.js` residual `Medora Medical Center` strings.
- **FUNCTIONALITY TO PRESERVE:** All Path A/B/C authorization rules, mandatory discharge blockers, privacy masking on `PT-1002`.
- **SAFETY CONTROLS TO PRESERVE:** Path C collection block prior to Doctor approval; blocked discharge with pending tasks/meds.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `nurse-portal/js/nurse-lab-flow.js`, `nurse-portal/js/patients.js`, `nurse-portal/js/app.js`, `nurse-portal/js/data.js`
- **ACCEPTANCE CRITERIA:** Zero `(undefined)` strings in search; zero `"Medora Medical Center"` references in visible Nurse Portal; Discharge pending count matches item sum.
- **REQUIRED RETEST:** Search `"Priya Patel"`, check `PT-1001` Discharge tab, test Path A/B/C in `#medication-laboratory`.
- **PRIORITY:** P1
- **DECISION REQUIRED:** No

### CHG-HR-10 — [P1] Missing Required Functionality

- **CHANGE ID:** CHG-HR-10
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Payroll Management (`payroll.js`)
- **CURRENT PROBLEM:** No post-finalization `Supplementary / Adjustment Run` workflow exists (`hasSupplementaryAdjUI=false`) once a monthly payroll run reaches `Finalized` lock.
- **ACTUAL USER IMPACT:** Payroll officers cannot issue audited retro-pay or correction deltas for finalized periods without risky manual workarounds.
- **OBSERVED OR POTENTIAL RISK:** Financial & Audit Risk — High Risk, High Likelihood.
- **CURRENT WORKFLOW:** Finalized run (`PR-2026-12`) has only read-only Payslips/Exports (`0` adjustment UI).
- **PROPOSED WORKFLOW:** From a Finalized run's employee row -> `Create Adjustment Run` -> Enter Delta (+/- Bonus, Overtime, Allowance, Deduction, Mandatory Reason) -> Submit -> Independent Approval -> Finalize -> Generate delta payslip linked via `parentRunId`.
- **EXACT UI CHANGE:** Add `Create Adjustment Run` action on Finalized runs in `payroll.js`, storing separate adjustment entries (`parentRunId`) so original finalized snapshot stays untouched.
- **FUNCTIONALITY TO PRESERVE:** Immutable lock on finalized runs & historical payslips.
- **SAFETY CONTROLS TO PRESERVE:** Never unlock original finalized snapshot; require independent approval & single-apply guard.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `hr-payroll-portal/js/payroll.js`, `hr-payroll-portal/js/data.js`
- **ACCEPTANCE CRITERIA:** Adjustment run alters delta net payout with full audit link while original `PR-2026-12` snapshot bytes remain unchanged.
- **REQUIRED RETEST:** Finalize `PR-2026-12` -> create Adjustment -> Approve -> Finalize -> check `%PDF-1.4` delta payslip.
- **PRIORITY:** P1
- **DECISION REQUIRED:** Yes — Confirm standalone `"Supplementary Adjustment Run"` vs next-month carry-forward credit policy.

### CHG-HR-01 / CHG-HR-06 / CHG-HR-07 / CHG-HR-08 — [P1] Missing Required Functionality / Functional Defect / Workflow Simplification

- **CHANGE ID:** CHG-HR-01 / CHG-HR-06 / CHG-HR-07 / CHG-HR-08
- **PORTAL:** HR & Payroll Portal
- **MODULE:** Recruitment (`recruitment-exit.js`), Rostering (`rostering-attendance-leave.js`), Settings
- **CURRENT PROBLEM:** 1) `approveJob` skips Dept Manager sign-off step (`Pending Dept Approval -> HR Approved`); 2) Admin `#rostering` lacks a `Shift Swap Approvals` queue (`hasShiftSwapTab=false`) & `Submit vs Publish` stage separation; 3) `Scheduling Constraints` config is completely unreachable (`hasEditableConstraintsInSettings=false`).
- **ACTUAL USER IMPACT:** Unapproved jobs/rosters risk bypassing departmental review, swap approvals lack an admin queue, and scheduling limits cannot be adjusted in UI.
- **OBSERVED OR POTENTIAL RISK:** Operational & Staffing Compliance Risk — High Risk, Medium Likelihood.
- **CURRENT WORKFLOW:** 1-click job post; 1-click roster publish; zero swap approval tab; hidden constraint engine.
- **PROPOSED WORKFLOW:** 1) Enforce `Pending Dept Approval` -> `Dept Manager Approve` -> `HR Approve & Post`; 2) Add `Swap Requests` queue + `Submit Roster -> Final Publish` in `#rostering`; 3) Add plain-English `Scheduling Policies` card inside `Settings -> HR & Payroll Defaults`.
- **EXACT UI CHANGE:** Split `approveJob` in `recruitment-exit.js`; add `Swap Requests` sub-view & two-step Publish in `rostering-attendance-leave.js`; render admin-gated `Scheduling Policies` inputs in Settings (`reports-admin.js` / `app.js`).
- **FUNCTIONALITY TO PRESERVE:** Clean 3-tab daily `Shift & Duty Roster` without technical Tier 1/2/3 jargon; zero-eligible fallback & `O(N+M)` conflict detector.
- **SAFETY CONTROLS TO PRESERVE:** Role gating (`Dept Manager`, `HR Admin`), Tier 1 rest/licence safety floors.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `hr-payroll-portal/js/recruitment-exit.js`, `hr-payroll-portal/js/rostering-attendance-leave.js`, `hr-payroll-portal/js/reports-admin.js`
- **ACCEPTANCE CRITERIA:** Vacancy transitions sequentially (`Dept Approve -> HR Post`); swap submitted in `#my-duty-roster` appears in HR `Swap Requests`; admin can view & save rest/weekly hour limits in Settings.
- **REQUIRED RETEST:** Verify `HR TASK 02`, `13`, `17`, `18` end-to-end.
- **PRIORITY:** P1
- **DECISION REQUIRED:** Yes — Confirm configurable vs non-overridable scheduling policy thresholds.

### CHG-LAB-06 / CHG-HR-11 / CHG-HR-04 — [P2] Merge Screens or Tabs / Workflow Simplification / Missing Required Functionality

- **CHANGE ID:** CHG-LAB-06 / CHG-HR-11 / CHG-HR-04
- **PORTAL:** Laboratory & HR Portals
- **MODULE:** Lab Appointments, Lab Inventory/Comms, HR Sidebar & Reports
- **CURRENT PROBLEM:** 1) Lab Appointments allows double-booking (`apptDoubleBookBlocked=false`) and splits 4 `+ Appointment` buttons; 2) Lab `#communications` splits alerts across 3 overlapping tabs; 3) HR `#employment` duplicates Staff Drawer (`12` tab/jump buttons inside `#hrDrawerOverlay`), and `#reports` lacks Excel export + Headcount/Recruitment reports.
- **ACTUAL USER IMPACT:** Redundant clicks, waiting-bay slot collisions, alert fragmentation, and manual CSV->Excel conversion.
- **OBSERVED OR POTENTIAL RISK:** Operational Friction — Medium Risk, High Likelihood.
- **CURRENT WORKFLOW:** 4 appointment buttons without conflict guard; 3 alert tabs; 15 HR sidebar modules; CSV/PDF only.
- **PROPOSED WORKFLOW:** 1) Single `+ New Appointment` with slot conflict guard; 2) Unified `Alerts & Notices` tab in Lab Comms; 3) Trim 4 duplicate overview buttons in `#hrDrawerOverlay` & fold `#employment` into `#staff`; 4) Add `.xls`/Excel export + `Headcount` & `Recruitment` report presets in HR `#reports`.
- **EXACT UI CHANGE:** Modify `orders-samples.js`, `safety-clinical.js`, `comp-ess-docs.js`, `reports-admin.js`.
- **FUNCTIONALITY TO PRESERVE:** Home/Care Program appointment types, Critical Result lock, 8-tab Employee Drawer, payroll confidentiality.
- **SAFETY CONTROLS TO PRESERVE:** Prevent slot double-booking; preserve salary RBAC on reports.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `laboratory-portal/js/orders-samples.js`, `laboratory-portal/js/safety-clinical.js`, `hr-payroll-portal/js/comp-ess-docs.js`, `hr-payroll-portal/js/reports-admin.js`
- **ACCEPTANCE CRITERIA:** Booking identical date+time+bay triggers conflict warning; HR Excel export downloads readable spreadsheet.
- **REQUIRED RETEST:** Verify `LAB TASK 17`, `LAB TASK 21`, `HR TASK 07`, `HR TASK 29`.
- **PRIORITY:** P2
- **DECISION REQUIRED:** No

### CHG-COM-01..06 (Cross-Portal Polish) — [P2] Minor UI Improvement / Safety Improvement

- **CHANGE ID:** CHG-COM-01..06 (Cross-Portal Polish)
- **PORTAL:** All 4 Portals
- **MODULE:** Header Profile Menu, Notification Bell, Toast Positioning, Empty States, Typography & Tap Targets
- **CURRENT PROBLEM:** 1) `Leave & Holidays` sits inside `#settings` (Nurse/Lab) or Admin `#leave` (HR) while absent from MedDir Profile menu; 2) `#toastContainer` top-right position in Lab intercepts clicks on `#profilePillBtn`; 3) Empty search results render generic text with no Reset button; 4) Base font is `12px` across Nurse/MedDir and MedDir has `28` buttons <32px high.
- **ACTUAL USER IMPACT:** Slightly inconsistent personal self-service discovery, accidental toast occlusion, stranded filtered lists, and eye strain on smaller ward monitors.
- **OBSERVED OR POTENTIAL RISK:** Usability Risk — Medium Risk, High Likelihood.
- **CURRENT WORKFLOW:** Inconsistent Profile links; top-right toast overlaps header profile; 12px font; plain empty state string.
- **PROPOSED WORKFLOW:** 1) Standardize Profile menu (`My Profile`, `My Duty Roster`, `Leave & Holidays`, `Preferences`, `Change Password`, `Sign Out`); 2) Move `#toastContainer` to bottom-right (`pointer-events: none` on container); 3) Add `Reset Filters` button to all empty states; 4) Bump minimum body typography to `13–14px` and action button min-height to `34px`.
- **EXACT UI CHANGE:** Update shared header/CSS tokens across `nurse-portal`, `laboratory-portal`, `hr-payroll-portal`, `medical-director-portal` CSS & HTML.
- **FUNCTIONALITY TO PRESERVE:** Monochrome/Medora visual identity, zero mobile overflow, existing Back navigation context preservation.
- **SAFETY CONTROLS TO PRESERVE:** Never suppress critical banners; preserve non-dismissible critical alerts.
- **FILES OR COMPONENTS LIKELY AFFECTED:** `*-portal/css/style.css`, `*-portal/css/components.css`, `*-portal/index.html`
- **ACCEPTANCE CRITERIA:** `a11yProbe` reports `bodyFont >= 13`, `smallBtns === 0` (<32px), zero toast occlusion over `#profilePillBtn`, consistent 6-item Profile menu.
- **REQUIRED RETEST:** Verify profile clicks after login toast & mobile `390x844` zero overflow across all 4 portals.
- **PRIORITY:** P2
- **DECISION REQUIRED:** No

---

## Section K — Mandatory Requirements and Safety Controls That Must Remain

1. **Clinical Identification & Pre-Analytical Safety:** Unchecked verbal/wristband 2-Identifier verification (`Name/MRN + DOB`) & Fasting/Consent checks; Specimen `Rejected` state immutability + `-RE` recollection linkage; L1/L2 QC Pass gate prior to Result Entry & Verification; OPD orders excluded from Nurse Portal; distinct Custody timestamps (`Collected != In Transit != Received != Accepted`).
2. **Medication & Clinical Safety:** Never auto-complete or bulk-administer MAR doses; unchecked 5-Rights & Allergy override acknowledgement; physiologic bounds validation; zero fabricated defaults when optional vitals left blank; non-dismissible Critical Alerts (`Mark All Read` must never clear unacknowledged clinical alerts); mandatory >=8-char break-glass & rejection reasons.
3. **Role Authority & Shift Accountability:** Strict Pathologist-only verification (`canVerifyResults`); Path C nurse lab collection blocked until Doctor authorization; Charge Nurse handover escalation when incoming nurse unavailable; split-nurse handover completion waiting for all receivers; no auto-completion of pending meds/tasks on handover.
4. **Financial & Governance Integrity:** HR Payroll independent Approval (`run.status === "Approved"`) before Finalize + approval invalidation if entries edited; immutable Finalized run & Payslip snapshots; unverified bank exclusion; self-approval block on personal leave; Medical Director dual independent approval on Temporary Exceptional Access with auto-expiry; CAPA approval distinct from Incident closure; read-only source audits/incidents; approved-only Governance PDF/CSV inclusion.

---

## Section L — Product-Owner Decisions Required

1. **Nurse Portal Shared Workstation Lock / PIN Policy (`NURSE TASK 01 / 22`):** Should the prototype add a nurse PIN/login switcher before accessing PHI so `Sign Out` locks the terminal properly, or remain open-entry with demo quick-switch?
2. **HR Compensation Formulas (`HR TASK 11`):** Confirm exact payroll formula definitions for **Fixed Retainer**, **Per-Procedure Fee**, and **Revenue Sharing** (e.g., `billedRevenue * revenueSharePct / 100`) so `computeCompensation()` matches hospital finance rules.
3. **Post-Finalization Payroll Adjustments (`HR TASK 25`):** Approve issuing adjustments as a separate linked **Supplementary Adjustment Run** (`parentRunId`) rather than carrying credits/debits into next month's draft cycle.
4. **HR Scheduling Policy Thresholds (`HR TASK 18`):** Confirm which roster limits (max weekly hours, min rest hours between shifts) HR Admin may edit inside `Settings -> HR & Payroll Defaults` vs locked hospital safety floors.
5. **Single-Hospital Seed Cleanup (`Nurse Portal data.js`):** Approve scrubbing remaining legacy `"Medora Medical Center"` history records & help-text references in Nurse `data.js` / `app.js` so 100% of records align under `City General Hospital`.

---

## Section M — Final Review Summary (Programmatically Verified Totals)

| Summary Metric | Verified Exact Count | Source Breakdown |
|---|---:|---|
| **Total Portals Discovered (Active)** | **4** | Nurse, Laboratory, HR & Payroll, Medical Director (7 additional scope portals absent / `NOT APPLICABLE`; mirror copies excluded) |
| **Total Sidebar Modules Reviewed** | **48** | Nurse (11) + Lab (11) + HR (15) + Medical Director (11) |
| **Total Real-World Tasks Attempted** | **88** | Nurse (22) + Lab (23) + HR (30) + Medical Director (13) |
| **Tasks Completed** | **48** | Directly verified as `COMPLETED` in Section B |
| **Tasks Completed with Difficulty** | **20** | Verified as `COMPLETED WITH DIFFICULTY` in Section B |
| **Tasks Partially Completed** | **16** | Verified as `PARTIALLY COMPLETED` in Section B |
| **Tasks Failed** | **2** | `NURSE TASK 22` (Sign Out session persists), `HR TASK 11` (5/9 comp models return `0`) |
| **Tasks Feature Missing** | **2** | `HR TASK 18` (Scheduling Policy UI), `HR TASK 25` (Supplementary Payroll Adjustment) |
| **Tasks Not Tested** | **0** | All 88 discovered portal tasks exercised |
| **Tasks with Observed Functional / Safety Defects** | **48** | Exact count of Section B tasks whose `OBSERVED DEFECTS` != `None` |
| **Risk Register Entries (Observed Defects + Potential Risks)** | **15** | Section D (`RSK-001`..`RSK-015`) |
| **Critical Severity Risks (`Risk Severity = Critical`)** | **5** | `RSK-001`, `RSK-002`, `RSK-003`, `RSK-004`, `RSK-005` (Section D) |
| **High-Priority Backlog Items (`P0` + `P1`)** | **10** | 5 `P0` + 5 `P1` implementation cards in Section J (of 12 consolidated cards) |
| **Unnecessary / Mergeable / Duplicate Screens in Matrix** | **9** | Classified `Merge`, `Move into contextual details`, or `Remove duplicate presentation` in Section E |
| **Tabs / Views Recommended for Merging or Consolidation** | **14** | Count of Section E rows with active merge/consolidation recommendation |
| **Duplicate / Bloated / Irrelevant Action Groups Flagged** | **7** | Section F controls classified `Duplicate`, `Bloat`, or `Irrelevant Multi-State Controls` |
| **Tasks with Flagged Unnecessary Filters** | **2** | Section B tasks reporting `UNNECESSARY FILTERS` != `None` |
| **Repeated Data-Entry Problems Identified** | **5** | Combined count across Section B & Section G form evaluations |
| **Forms with Recommended Simplifications** | **8** | Section G form simplification blueprints |

*Accounting Check: Completed (48) + Completed with Difficulty (20) + Partially Completed (16) + Failed (2) + Feature Missing (2) + Not Tested (0) = **88** == Total Tasks (**88**).*


---

# HUMAN FACTORS CORRECTION, WORKFLOW SIMPLIFICATION & REGRESSION TESTING RESULTS — 2026-12-07

**Scope:** Targeted Human-Factors Correction, Extreme Workflow Simplification, P0 Clinical & Financial Safety Hardening, Single-Hospital Normalization (`Medora Hospital`), Mirror Synchronization, and Real-World Playwright Chromium Regression Testing across all 4 authoritative Medora frontend portals.
**Regression Run Verdict:** **46/46 Playwright E2E Assertions PASSED (0 FAILED), 0 Console Errors, 0 Page Errors**, JS AST syntax clean (`node --check`), and 17/17 Nurse Portal mirror files hash-verified across `s:\medora\` and `s:\medora\nurse-portal-live\`.

---

## 1. Executive Before/After Simplification & Safety Summary

| Dimension | Baseline Audit State (Pre-Correction) | Post-Correction Verified State |
|---|---|---|
| **Single-Hospital Identity** | Residual `"City General Hospital"` strings, multi-hospital switcher copy, `"Dual Facility Accreditation Letterhead"` | Normalized consistently to **`Medora Hospital`** across all 4 headers, `DataStore.get()` normalizers (`_normalizeSingleHospital`), and report templates while preserving historical IDs |
| **Clinical & Handover Safety (`P0`)** | Pre-checked patient identity / handover checkboxes; pre-selected `Given` MAR outcome; fabricated defaults (`105`, `172`, `70.5`, `23.8`); un-gated Pathologist sign-off & `qcPassed=true` auto-stamp | Unchecked-by-default identity/consent/handover boxes; explicit MAR outcome + mandatory hold/miss/refuse note; blank optional vitals saved as `null` (`—` display); role-gated Lab actions (`isPhleb`/`canProcess`/`canVerify`); readonly signed-in performer fields; interactive Critical Read-Back modal; Pathologist attestation + live QC gate |
| **Compensation & Payroll Integrity (`P0`)** | 5 of 9 compensation models (`Per-Procedure Fee`, `Fixed Retainer`, `Revenue Sharing`, `Combination Compensation`, etc.) fell back to `$0`; negative inputs unguarded; immutable runs lacked adjustment path | All **9 compensation models** implemented in `DataStore.computeCompensation`, dynamic model-specific form inputs (`_toggleCompModalFields`), negative-value guard, missing-variable exception flagging, and linked **Supplementary Adjustment Run** preserving finalized runs |
| **Action / Modal / Tab Density** | 6-button inline task row `<details>` menus; duplicate Escalate buttons; 4 separate Lab appointment buttons; 2 Lab inventory buttons; 5 Lab comm tabs; 4 MedDir policy tabs; duplicate drawer links | Consolidated `1 Primary CTA + ⋮ More` task row (`openTaskMoreModal`); tucked `Prototype Demo Controls` in Nurse Lab; `+ New Appointment` & `New Request` single entry points in Lab; **3** Lab Comm tabs; **4-tab** Lab Samples preserved; **2** MedDir Policy lifecycle tabs (`Pending Approval`, `Published & Archive`) + category dropdown |
| **Authentication & Session Lifecycle** | Nurse `Sign Out` left session active; MedDir session check validated | Nurse `signOutNow()` clears `sessionStorage`, shows non-blocking end-of-shift summary, and locks workspace until re-authentication |
| **Notification Non-Interference & Touch** | Top-right `.toast-container` (`top: 24px`) overlapped Global Search/header controls; compact `.btn-sm` tap targets | Moved `.toast-container` to `bottom: 24px; right: 24px;`; increased button typography and `.btn-sm` height to `34px`; uniform 6-link `#profileDropdown` across all 4 portals |
| **Exports & Enterprise Reporting** | HR lacked Headcount/Recruitment reports & CSV/HTML table pseudo-Excel exports | Added **Employee Headcount Report** & **Recruitment Summary Report**, plus binary **OOXML `.xlsx` export** (`_buildXlsxBinary` PK-ZIP + XML validated at 7,838 bytes / 6 entries) |

---

## 2. File Inventory Modified Across Portals & Synchronized Mirrors

### Authoritative Portals
1. **Nurse Portal (`s:\medora\nurse-portal\`):**
   - `index.html`, `css/components.css`, `js/data.js`, `js/auth.js`, `js/app.js`, `js/dashboard.js`, `js/navigation.js`, `js/tasks.js`, `js/patients.js`, `js/clinical.js`, `js/shift-handover.js`, `js/nurse-lab-flow.js`, `js/shared-lab-flow.js`
2. **Laboratory Portal (`s:\medora\laboratory-portal\`):**
   - `index.html`, `css/components.css`, `js/data.js`, `js/dashboard.js`, `js/shared-lab-flow.js`, `js/connected-lab-ui.js`, `js/orders-samples.js`, `js/ops-admin.js`
3. **HR & Payroll Portal (`s:\medora\hr-payroll-portal\`):**
   - `index.html`, `css/components.css`, `js/data.js`, `js/staff-licences.js`, `js/recruitment-exit.js`, `js/rostering-attendance-leave.js`, `js/comp-ess-docs.js`, `js/payroll.js`, `js/reports-admin.js`
4. **Medical Director Portal (`s:\medora\medical-director-portal\`):**
   - `index.html`, `css/components.css`, `js/data.js`, `js/approvals-policies-audits.js`

### Synchronized Nurse Portal Deployment Mirrors (Hash-Verified 17/17 Parity)
- Root mirror (`s:\medora\index.html`, `s:\medora\js\*`, `s:\medora\css\*`)
- Live mirror (`s:\medora\nurse-portal-live\index.html`, `s:\medora\nurse-portal-live\js\*`, `s:\medora\nurse-portal-live\css\*`)

---

## 3. Resolution of Key Product-Owner Decisions (Section L Alignment)

- **Nurse Sign-Out vs Handover:** Sign-out immediately clears `sessionStorage` with a non-blocking summary of open tasks/meds so emergency shifts are never trapped behind forced wizards.
- **Urgent Alert Navigation (`navigateToUrgent`):** Silently auto-saves active form drafts and records `_lastInterruptedEntry` so the nurse can click `Resume Previous Task` in `#medoraGlobalBackBar` after reviewing critical alerts.
- **Lab Role Separation & Samples Structure:** Strictly preserved the simplified 4-tab Lab Samples module (`Pending Collection (OPD)`, `Receiving & Verification`, `Rejection & Recollection`, `Tracking & Storage`) while enforcing server-less role gates (Phlebotomy blocked from result entry/verification; MLS/Pathologist sign-off gated behind live QC & explicit attestation).
- ** HR Supplementary Payroll Adjustments:** Finalized runs remain immutable; post-finalization adjustments launch linked supplementary adjustment runs (`linkedBaseRunId`).
- **Standardized Facility Identity:** All 4 portals normalize facility branding and historical demonstration records safely to **`Medora Hospital`**.

---

## 4. Playwright Headless Chrome Regression Test Matrix (46 / 46 Passed)

Executed against `http://localhost:8001` (Nurse), `http://localhost:8002` (Laboratory), `http://localhost:8003` (HR & Payroll), and `http://localhost:8004` (Medical Director) using Chrome headless across `1440×900` desktop and `390×844` mobile viewports.

| Portal | Check # | Verified Test Case | Outcome | Measured Evidence / Detail |
|---|---:|---|---|---|
| **Nurse** | 1 | Single-Hospital Header Identity | **PASS** | `Medora Hospital` |
| **Nurse** | 2 | Uniform Profile Dropdown (6 items) | **PASS** | `["My Profile","My Duty Roster","Leave & Holidays","Preferences","Change Password","Sign Out"]` |
| **Nurse** | 3 | Non-blocking Bottom-Right Toast Container | **PASS** | `bottom=24px` |
| **Nurse** | 4 | Dashboard My Assigned Patients + Bottom Shift Handover | **PASS** | Verified default assigned scope & bottom handover card |
| **Nurse** | 5 | Global Search Renders Without `(undefined)` | **PASS** | Clean clinical visit / patient subtitles |
| **Nurse** | 6 | Tasks & Inpatient Consolidated Row Actions (`⋮ More`) | **PASS** | `moreBtns=12` |
| **Nurse** | 7 | Unified Task Exception Modal Opens | **PASS** | `#taskUnifiedExcType` present |
| **Nurse** | 8 | Vitals Form Starts Without Fabricated Defaults | **PASS** | `sys=''`, `wt=''`, `pain=''` |
| **Nurse** | 9 | Blank Optional Vitals Stored Null (No `172`/`70.5`/`105`) | **PASS** | `{"sys":128,"wt":null,"glucose":null}` in `vitalsLog` |
| **Nurse** | 10 | MAR Modal Requires Explicit Outcome (No Preselected Given) | **PASS** | `outcome=''` |
| **Nurse** | 11 | Lab Orders Tucked Prototype Demo Controls & 4 Clean Tabs | **PASS** | `<summary>Prototype Demo Controls</summary>` verified |
| **Nurse** | 12 | Split Handover Checkboxes Unchecked By Default | **PASS** | `ack=false,false,false` for incoming nurse `NUR-1042` |
| **Nurse** | 13 | Assessment Collapsible Specialist Sections & Single Note Selector | **PASS** | `#assessNoteType` + collapsed `Physical Systems` |
| **Nurse** | 14 | Mobile (`390×844`) Zero Horizontal Overflow | **PASS** | `scrollWidth <= innerWidth + 2` |
| **Nurse** | 15 | Sign Out Clears `sessionStorage` | **PASS** | `sessionStorage.getItem(Auth.SESSION_KEY) === null` |
| **Nurse** | 16 | Zero Console / Page Errors | **PASS** | 0 errors |
| **Lab** | 17 | Single-Hospital Header Identity | **PASS** | `Medora Hospital` |
| **Lab** | 18 | Phlebotomy Role-Specific Dashboard Queue | **PASS** | `Phlebotomy & Intake Quick Queue` active, Sign-Off hidden |
| **Lab** | 19 | Samples Preserved 4-Tab Simplified Layout | **PASS** | `tabs=4` |
| **Lab** | 20 | OPD Collect Checkboxes Unchecked + Tech Readonly | **PASS** | 4 checks unchecked + `#opdCollectTech[readonly]` |
| **Lab** | 21 | Phlebotomy Blocked From Result Entry | **PASS** | Modal blocked for Phlebotomy role |
| **Lab** | 22 | Consolidated `+ New Appointment` Button | **PASS** | Single appointment CTA (`count=1`) |
| **Lab** | 23 | Consolidated Single Inventory `New Request` | **PASS** | Separate duplicate equipment request CTA removed |
| **Lab** | 24 | Communications Merged to 3 Tabs | **PASS** | `tabs=3` |
| **Lab** | 25 | Pathologist Role-Specific Sign-Off Dashboard | **PASS** | `Pathologist Sign-Off` queue displayed for `LAB-2001` |
| **Lab** | 26 | Pathologist Attestation & QC Gate + 100-Order Rush Render | **PASS** | Attestation & QC gates blocked invalid sign-off; 100-order render completed in `108ms` |
| **Lab** | 27 | Rejected Specimen Blocked From Receipt | **PASS** | Rejected specimen blocked with replacement guidance |
| **Lab** | 28 | Mobile (`390×844`) Zero Horizontal Overflow | **PASS** | `scrollWidth <= innerWidth + 2` |
| **Lab** | 29 | Zero Console / Page Errors | **PASS** | 0 errors |
| **HR** | 30 | Single-Hospital Header Identity | **PASS** | `Medora Hospital` |
| **HR** | 31 | All 9 Compensation Models + Missing/Negative Guards | **PASS** | All 9 `COMP_MODELS`, zero/missing fee review flags, negative blocked |
| **HR** | 32 | Staff Table Inline Remove Removed | **PASS** | `0` inline table Remove buttons |
| **HR** | 33 | Employee Drawer Removes Duplicate Tab Links | **PASS** | Duplicate tab-mirror buttons removed |
| **HR** | 34 | Licences Default Filter Action Needed | **PASS** | `Action Needed` active by default |
| **HR** | 35 | Recruitment 2-Step Dept → HR Approval Enforced | **PASS** | Early HR approve blocked until Dept approval completes |
| **HR** | 36 | 1,000-Staff Batch Payroll Calculation | **PASS** | Calculated 1,000 entries in `6ms` |
| **HR** | 37 | Linked Supplementary Adjustment Run Preserves Immutable Finalized Run | **PASS** | Adjustment run created with `linkedBaseRunId` leaving finalized snapshot intact |
| **HR** | 38 | Genuine Binary `.xlsx` OOXML Export (PK Zip + XML Valid) | **PASS** | `bytes=7838, entries=6` (`PK` magic bytes, `xl/workbook.xml`, `xl/worksheets/sheet1.xml`) |
| **HR** | 39 | Mobile (`390×844`) Zero Horizontal Overflow | **PASS** | `scrollWidth <= innerWidth + 2` |
| **HR** | 40 | Zero Console / Page Errors | **PASS** | 0 errors |
| **MedDir** | 41 | Single-Hospital Header Identity | **PASS** | `Medora Hospital` |
| **MedDir** | 42 | Policies Consolidated 2 Lifecycle Tabs + SOP/Protocol Filter | **PASS** | `tabs=2` + `SOPs Only` / `Clinical Protocols Only` selector |
| **MedDir** | 43 | Audits Duplicate Top Follow-up Button Removed | **PASS** | `0` duplicate header buttons |
| **MedDir** | 44 | Approvals Submission Completeness & Revision Clarity Shown | **PASS** | `Submission Completeness Check` + version indicator verified |
| **MedDir** | 45 | Mobile (`390×844`) Zero Horizontal Overflow | **PASS** | `scrollWidth <= innerWidth + 2` |
| **MedDir** | 46 | Zero Console / Page Errors | **PASS** | 0 errors |

**Overall Final Regression Result:** **`46 / 46 PASSED (0 FAILED)`**. All portals verified ready for continued frontend prototype review under **`Medora Hospital`**.
