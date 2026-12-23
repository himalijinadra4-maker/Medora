# MEDORA final functional audit

**Delivery status:** Local demonstration updated and verified in part. The current portal is accessible at http://localhost:8787. The 15 sidebar destinations, Settings structure and existing visual system were retained. Leave Management is internal to Settings.

**Classification:** Implemented means the stated local behavior exists and has evidence below. Partial means at least one requested behavior or live integration is missing. Missing means the named feature was not available. Not Verified means the current audit did not establish that the behavior works.

## Patient, staff and cross-portal data consistency

| Source and fields | Result |
| --- | --- |
| Imaging identity export | Six shared permanent patient IDs matched on name, local MRN, universal Medora ID, local patient ID, date of birth and gender. Imaging appends “(Trauma)” to the temporary emergency patient display name. The temporary ID, MRN and local ID match. |
| Reception identity export | Identified five shared patient IDs. Samuel Mensah’s phone and address differ. The five comparable insurance provider/policy pairs differed. A canonical insurance authority is needed before overwriting existing policy history or claims. |
| Reception appointments and admissions | None of the four Billing OPD appointment IDs matched the Reception fixture IDs. The two regular Billing admission IDs ADM-101 and ADM-102 appeared in Reception. The Billing emergency admission ID ADM-109 did not. |
| Doctor | St. Jude patient, appointment, consultation, prescription, laboratory and imaging datasets were located. Full source-to-source encounter, doctor ID and order identity verification remains open. |
| Facility Administrator | James Miller is listed as STF-ADM-02 / MPRO-11018 at St. Jude. The Administrator audit also identifies him as BILL-2026-018. Its staff phone differs from Billing and its exported staff schedules omit James. Grace’s supervisor assignment and James’s leave entitlement are absent from the reviewed scheduling dataset. Public holiday dates were copied from the Administrator calendar into the demo leave configuration. |
| Facility tariff | Matching codes and rates were found for registration and OPD consultation samples. Full service, bed, branch, tax and rule reconciliation remains open. Billing uses its existing GHS configuration and preserves invoice history. |
| Missing sources | No standalone Pharmacy or Nurse project, signed original 28-module matrix, complete authoritative scheduling export, project-lead source file beyond the supplied brief, or shared production backend was present in the accessible workspace. Reception and Facility Admin contain pharmacy fixtures. |

## Original client capabilities

This maps the 28 functional areas recoverable from the supplied brief. The signed client matrix and its numbering were unavailable.

| # | Capability | Classification |
| --- | --- | --- |
| 1 | Authentication | Partial. James and Grace demo sign-in and sign-out verified. Production identity and MFA require a backend. |
| 2 | Finance Dashboard | Partial. Local metrics and prior card routing retained. Cross-portal transactions are absent. |
| 3 | Patient Billing | Implemented for linked demo identities, encounters and the charge capture interface. |
| 4 | Automatic Charge Capture | Partial. Idempotent capture from configured demo orders with known prices. Department event feeds remain missing. |
| 5 | Invoice Management | Implemented for local draft, finalized invoice, approved cancellation and linked notes. |
| 6 | Payment Collection | Partial. Full, partial, split and method-specific local entry. Enabled methods are facility-configured. Live gateway confirmation is missing. |
| 7 | Payment Receipts | Partial. Preview, reference, cashier/counter, export and duplicate print workflow retained. Email is simulated. |
| 8 | Refund Management | Implemented for local request, independent approval and documented completion or failure. External payout remains an integration. |
| 9 | Discount Management | Implemented for approved linked credits while preserving the original invoice total. |
| 10 | Credit & Outstanding | Partial. Local invoice balances update. Full configured credit policy and reminders were not reverified. |
| 11 | Accounts Receivable | Partial. Local patient and insurer receivables are supported. Complete historical allocations and live identity remain open. |
| 12 | Accounts Payable | Not Verified beyond tab smoke test. |
| 13 | Cash Management | Implemented for the tested local cash, transfer and shift closing paths. |
| 14 | Revenue Management | Partial. Local reporting retained. Mixed-department allocation needs a configured rule and verified allocation data. |
| 15 | Tax Management | Partial. Existing tax configuration and invoice snapshotting retained. Facility tax rule discrepancy remains unresolved. |
| 16 | Financial Reports | Partial. Existing financial reports retained and browsed. A full financial tie-out across every export remains open. |
| 17 | Patient Financial History | Implemented locally with linked ledger records and structured details. |
| 18 | Department Billing | Partial. Demo order links and rates are available for configured examples. Full department workflows require feeds. |
| 19 | Financial Approvals | Implemented locally for tested manager/cashier separation, discounts, refunds, cancellations, write-offs and voids. |
| 20 | Notifications | Partial. Local targeted leave notifications are implemented. Notification catalog and delivery channels were not exhaustively verified. |
| 21 | Audit Logs | Implemented locally for the modified workflows. Logs are browser-local. |
| 22 | User Management | Not Verified beyond entry point and role restrictions. |
| 23 | Settings | Implemented locally for availability history and leave review. Authorized scheduling handoff remains local. |
| 24 | Reports & Export | Partial. Existing CSV, Excel and PDF retained. This pass did not redownload every variant. |
| 25 | Loyalty Programme | Not Verified. Existing demo behavior and policies were retained. |
| 26 | Multi-Entity & Group Billing | Not Verified beyond tab smoke test. |
| 27 | Referral Revenue Attribution | Not Verified beyond tab smoke test. |
| 28 | Revenue Split | Not Verified beyond tab smoke test. |

## Latest project-lead workflow coverage

| Brief area | Classification and evidence |
| --- | --- |
| 1–3. Scope, design and data audit | Partial. Portal design retained and accessible sibling fixtures compared. Authoritative cross-portal reconciliation remains open. |
| 4. Dashboard | Partial. Compact filters and local record calculations retained. Live upstream collections require integration. |
| 5–6. Automatic charge capture and normal OPD sequence | Partial. Order replay and pricing validation are tested. Registration, booking, cashier handoff and Doctor queue were not verified end to end. |
| 7–8. Patient Billing and Ledger | Implemented for demo records. Original patient details and single ledger selector retained. |
| 9. Invoice Management | Implemented for tested local draft/reservation, cancellation and credit paths. External email is simulated. |
| 10–12. Payments, Receipts and Advances | Partial. MRN, linked invoice, cashier, active counter and shift, tender/change, conditioned digital fields, receipt and balance verified locally. Advance purpose and preview are available. Real payment providers and outbound receipt delivery are missing. |
| 13. Emergency | Partial. Demo Reception admission links the same patient’s Emergency and IPD encounters and preserves source charges and deposits. Live emergency registration, bed assignment and transfer policy are missing. |
| 14–15. IPD and Discharge | Partial. Running bills, linked interim/final invoice paths, advance application, insurer settlement and clearance exist locally. Daily bed event feed, configured clinical approval, and discharge completion need upstream integration. |
| 16–18. Pharmacy, Lab, Imaging and OT | Partial. Linked demo service orders exist. Live Pharmacy inventory, returns, Lab/Imaging ordering feeds, and OT estimate-to-actual tracking were not completed. |
| 19. Insurance / TPA | Partial. Verified coverage, tagged items, preparation, recorded submission, insurer decision, settlement and manager-approved write-off are implemented locally. Live eligibility, TPA exchange and production policy reconciliation are missing. |
| 20–21. Refunds, Discounts and Roles | Implemented for tested local branches. There is no external refund execution. |
| 22. Department-wise Collections | Partial. Service department and collecting counter are separate on local transactions. Authoritative line-level allocation of mixed-department payment remains open. |
| 23–25. Cashier, Bank Deposit and Reconciliation | Partial. Cashier shift, documented bank transfer, date-based cash reversals, manual matching of digital references and manager close are implemented. Uploads and independent provider or bank reconciliation feeds are missing. |
| 26. Accounts | Partial. Local accounts and dated balances are available. Exhaustive AP and reminder testing remains open. |
| 27–28. Original scope and configuration | Partial. Navigation preserved. Canonical policies and full regressions are outstanding. |
| 29. Demo records | Partial. Existing records, a sample active shift, demo emergency link and two leave fixtures are available. The full requested fixture matrix was not seeded. |
| 30–31. Field audit and E2E | Partial. Evidence and unverified paths are listed below. |
| 32–33. Integration and deliverables | Partial. This report documents verified local evidence and remaining external dependencies. |
| Settings addendum | Partial. Activity and administrative leave workflow implemented and checked. Staff assignment, leave entitlement and leave document policies require authorization from the Facility Administrator source. Attachment persistence and live scheduling sync are missing. |

## Field-level data sources checked

| Form | Autofill and configured inputs | Staff-entered fields and validation | Resulting records |
| --- | --- | --- | --- |
| Manual charge / demo order sync | Source order, patient, encounter, catalog price, quantity and department | Manual capture requires a reason. Shared validation rejects invalid sources and deduplicates by service reference. | One charge, audit entry and ledger item. |
| Invoice | Eligible charge lines for patient and encounter, unit rates, taxes from local configuration | Staff selects lines and draft or final status. Existing charge links are validated before mutation. | Invoice and charge reservation or posting. |
| Payment | Linked patient/MRN, invoice, encounter, outstanding balance, available advance, insurer share, logged-in cashier, counter and open shift | Amount, enabled method and applicable tender/change, terminal, provider, configured bank account and verified reference. Collection validates available balance and duplicate references. | One payment, invoice state update, one numbered receipt, ledger and audit. |
| Advance | Patient registry, owned encounter, current account/counter and configured method | Purpose, amount, reference and verification. Allocation validates available advance and patient payable. | Advance payment and receipt, or allocation without another collection. |
| Insurance / TPA | Invoice, registered policy and insurer, authorized amounts and tagged lines | Staff records evidence references, decision, claimed amount, settlement and write-off reason. | Separate claim, insurer decision, settlement payment or approved credit. |
| Refund / discount / void | Original payment or invoice, balance and requesting staff | Amount, reason and approval. Refund outcome records the documented payout or failure reference. | Request, independent decision and separate completed refund, credit or reversal. |
| Deposit / closing | Assigned drawer, active shift, configured masked account, cash balance and transactions | Amount, slip reference, depositor and date. Closing accepts physical count and matches digital references before review. | Transfer record, cash movement, reconciliation and audit. |
| Availability | Logged-in staff, session and availability events, Accra local day boundary | User selects Online or Offline. Login and logout are recorded by auth. | Staff-local history and availability audit. Financial shift remains separate. |
| Leave | Staff and facility, local demo schedule, holiday list and assigned approver | Type, dates, full or half day, reason. Workdays are counted and overlap rejected. Independent approver supplies a decision reason. | Administrative leave request, targeted notifications, and approved absence with Facility Administrator staff ID for handoff. |

## End-to-end tests and evidence

| Requested test | Result |
| --- | --- |
| 1. Normal OPD | Partial. Downstream collection and receipt verified against demo records. Registration, booking and Doctor queue handoff remain unverified. |
| 2. Department integration | Partial. Idempotent order capture and configured pricing tested. External order ingestion and counter routing were not established. |
| 3. Partial payment | Implemented. Browser recorded GHS 10 paid from GHS 20 tendered, GHS 10 change and GHS 520 remaining. Automated test verified final settlement and later approved void. |
| 4. Advance | Implemented locally in automated tests. Application updated the invoice without increasing collections. |
| 5. Emergency | Partial. Test linked one emergency and IPD account with the same patient and preserved one charge and its advance. Actual Reception integration was unavailable. |
| 6. IPD | Partial. Final invoice and settlement tested. The full browser admission, interim invoice and final settlement sequence was not rerun. |
| 7. Discharge | Partial. Automated test enforced clinical approval, then final billing, advance, insurer settlement, patient payment and financial clearance. Clinical discharge completion is unverified. |
| 8. Insurance | Partial. Coverage, claim submission, verified settlement and write-off checks passed locally. Live coverage and partial insurer response integration was not available. |
| 9. Refund | Implemented locally in automated tests. Independent approval, documented completion, duplicate prevention and report math verified. |
| 10. Bank deposit | Implemented locally in the browser. Recorded GHS 15 using the configured account and slip reference. Expected closing cash was GHS 920 after the payment and deposit. |
| 11. Shift reconciliation | Implemented for the physical path. Browser submitted GHS 920 counted against GHS 920 expected and Grace approved closure. The digital matching interface was implemented but not full browser-tested with a settlement file. |
| 12. Roles | Implemented locally. James submitted, Grace approved, self-approval was rejected by automated tests. |
| 13. UI audit | Partial. All 15 main destinations and 53 main-tab controls opened. Targeted profile, leave, payment, receipt, bank deposit and manager closing workflows ran without browser console errors. Exhaustive control, export, print and responsive checks remain open. |
| Settings addendum | Browser confirmed availability changes, a two-working-day leave request across public holidays, manager approval and reload persistence. Automated tests exercised half days, invalid ranges, overlap, rejection, notifications, historical activity and approved scheduling handoff. |

Run `node --test tests/billing-workflows.test.js`. All 13 tests and JavaScript syntax checks passed. The local financial and staff workflows use fictional records and browser storage.

## Files modified

- `index.html`, `js/components.js`, `js/data.js`, `js/store.js`
- `js/pages/billing-workspace.js`, `cash-management.js`, `patient-billing.js`, `payments-receipts.js`, `refunds-discounts.js`, `settings.js`, `staff-settings.js`
- `tests/billing-workflows.test.js`, this audit report
