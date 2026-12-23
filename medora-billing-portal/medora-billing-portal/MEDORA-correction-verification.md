# MEDORA Billing correction and verification report

## Updated preview

Run `node server.js` in this project directory and open [MEDORA Billing](http://localhost:8787/). The review copy runs at [port 8788](http://127.0.0.1:8788/). Quick Demo One-Click Sign In opens the Billing Executive demonstration.

## Findings from named records

| Record | Classification | Finding |
| --- | --- | --- |
| Marcus Vance, ADM-102 / ENC-IPD-102 | Implemented and Tested | GHS 1,980 of eligible service rows plus two existing bed periods at GHS 220 and GHS 420 reconcile to GHS 2,620 unbilled. The GHS 530 interim invoice is separate and has no successful payment. Estimated unsettled liability is GHS 3,150. Its two legacy line items have no captured charge IDs. |
| PAY-2026-304 | Implemented and Tested | Attempted GHS 530, confirmed GHS 0, invoice balance GHS 530. No receipt. The record supplies James Miller, Bank Transfer, the transaction reference and the simulated gateway rejection note. The counter and shift are absent. The UI displays missing attribution and offers a separate authorized payment action. |
| David Kim, INV-2026-1005 | Implemented and Tested | The GHS 450 subscription draft has no finalized invoice liability. Store finalization validates the draft, permissions and charge links. |
| Ethan Brooks, ADM-101 | Partially Implemented | The available project starts with documented clinical approval and no final invoice. The local workflow test generates a final invoice and exercises advances, insurer settlement, patient payment and financial clearance. The described paid GHS 4,760 invoice was absent from the source snapshot. It was not seeded as a completed transaction. |
| Unknown Emergency Patient, ADM-109 | Implemented and Tested | GHS 250 recorded emergency service and GHS 220 occupancy yield GHS 470 estimated, with no clinical approval or final invoice. The discharge table labels the amount as an estimate. |
| Cash drawer opening and previous count | Implemented and Tested | Opening comes from the selected drawer's dated shift. The main drawer's opening is explicitly seeded at GHS 1,500. The previous GHS 1,500 is a count, and there is no documented transfer of that count to a Reception shift. Dates/drawers without a shift use zero opening and show that no shift opened. |
| Olivia Wilson, CLM-2026-401 | Implemented and Tested | Full/partial/rejected decision validation, live amount preview and documented remittance tested. GHS 150 partial approval on a GHS 240 claim leaves GHS 90 under review. Approval creates no payment. Confirmed bank settlement reduces the insurer receivable by GHS 150. |

## Field-level provenance

- Patient ID, MRN, name and phone search use the Billing patient registry. Appointment and invoice search use the patient's linked encounter and invoice records. Dates, source, amounts, MRNs and references are rendered from those records.
- Charges, occupancy, invoice totals and adjustments use captured charge records, admission bed periods, finalized invoice lines and separate refund and credit records. Bed occupancy IDs are written to newly generated final invoices. Existing historical final invoices fall back to matching their occupancy descriptions and rates.
- Cashier, counter and shift are independent fields. Recorded counter IDs resolve against the facility counter catalogue. Unattributed records are displayed as such. Drawer summaries use dated shifts and movements. Configured bank accounts supply masked numbers and account holders.
- Insurer and policy fields come from the recorded claim and linked patient and invoice. Insurer decision metadata and remittance are recorded separately. Supporting documents currently use a reference field. No document transfer service was available.
- Staff activity and leave use existing demo identities, local availability timestamps and the source-labelled demo schedule. The authorized staff scheduling and entitlement export is still required for production.
- Accessible sibling projects include Reception, Doctor, Imaging and Facility Admin. The retained [prior audit](MEDORA-final-functional-audit.md) records the identity comparisons and discrepancies. Billing's Reception-attributed fixture links internally. Its invoice, encounter and payment references could not be independently matched to the Reception export. Standalone Pharmacy and Laboratory projects, the Insurance Claims Portal, the separately titled project lead brief, and original screenshots were unavailable. This pass used the correction brief and the supplied 28-module catalogue.

## Original 28-module audit

| ID | Module | Classification | Evidence or gap |
| --- | --- | --- | --- |
| BILL-P1-001 | Authentication | Partially Implemented | Quick demo login verified. Production identity, MFA and recovery require the identity service. |
| BILL-P1-002 | Finance Dashboard | Partially Implemented | Dashboard and compact filter entry opened. Collection maths tested. Each card/filter combination remains unverified. |
| BILL-P1-003 | Patient Billing | Partially Implemented | Existing encounters, service billing and locally linked admissions. Source department feeds and exact OPD handoff require upstream verification. |
| BILL-P1-004 | Automatic Charge Capture | Partially Implemented | Configured local orders and replay prevention tested. Upstream triggers and fee schedules are unverified. |
| BILL-P1-005 | Invoice Management | Implemented and Tested | Invoice tabs opened. Eligible charges, draft exclusion, draft finalization and duplicate rejection tested. Browser print and delivery unverified. |
| BILL-P1-006 | Payment Collection | Partially Implemented | Partial, full, failed, advance and void outcomes covered. Real payment settlement and all split-method combinations unverified. |
| BILL-P1-007 | Payment Receipts | Partially Implemented | Local receipt references and failed receipt exclusion tested. Physical printing, reprint and outbound delivery not rerun. |
| BILL-P1-008 | Refund Management | Implemented and Tested | Local independent approval, processing and accounting tested. External payout requires integration. |
| BILL-P1-009 | Discount Management | Implemented and Tested | Approved discounts post linked credits and preserve finalized invoice totals. |
| BILL-P1-010 | Credit & Outstanding Payments | Partially Implemented | Outstanding amount and draft separation tested. Collection reminders and configurable aging policy not fully retested. |
| BILL-P1-011 | Accounts Receivable | Partially Implemented | Ledger, insurer and patient balances tested for targeted scenarios. Aging and every report filter not fully checked. |
| BILL-P1-012 | Accounts Payable | Not Verified | Module tabs opened. Supplier payment and reversals not rerun. |
| BILL-P1-013 | Cash Management | Partially Implemented | Date/drawer and cash tabs checked. Opening, deposit accounting and manager closure tested. Supporting attachment and provider files unavailable. |
| BILL-P1-014 | Revenue Management | Partially Implemented | Revenue tabs opened. Net collections and reversals reconcile in tests. Mixed-department allocation remains unverified. |
| BILL-P1-015 | Tax Management | Not Verified | Existing tax configuration and invoice calculation retained. Facility tariff, tax policy and full regression remain open. |
| BILL-P1-016 | Financial Reports | Partially Implemented | Report tabs opened. Dated transaction totals tested. Every filter, download and print variant remains unverified. |
| BILL-P1-017 | Patient Financial History | Implemented and Tested | Marcus’s ledger cards, rows, bed charges and failed payment modal validated. |
| BILL-P1-018 | Department Billing | Partially Implemented | Local source/department attribution and charge replay tested. Complete linked counter and department feeds unavailable. |
| BILL-P1-019 | Financial Approvals | Implemented and Tested | Local manager separation, self-approval, refund, credit and shift review covered. |
| BILL-P1-020 | Notifications | Partially Implemented | Leave notification tested. Complete notification action and channel coverage remains unverified. |
| BILL-P1-021 | Audit Log | Partially Implemented | Modified transactions record references and actors. Durable audit persistence requires backend. |
| BILL-P1-022 | User Management | Not Verified | Existing user administration retained. Full onboarding/identity provider integration unavailable. |
| BILL-P1-023 | Settings | Partially Implemented | Online history and leave tested. Authorized schedule and entitlement source remains incomplete. |
| BILL-P1-024 | Reports & Export | Not Verified | Existing export controls retained. File downloads and physical print not repeated during this correction. |
| BILL-P1-025 | Loyalty Programme | Not Verified | Existing tab opened. Redemption workflow and configured policy were not retested. |
| BILL-P1-026 | Multi-Entity & Group Billing | Not Verified | Existing tab opened. Cross-entity posting and scope restrictions not verified against shared data. |
| BILL-P1-027 | Referral Revenue Attribution | Not Verified | Existing tab opened. Print/delivery and partner settlement were not retested. |
| BILL-P1-028 | Revenue Split Configuration | Not Verified | Existing tab opened. Agreement review and production allocation policy were not retested. |

## Project lead scenarios

| Scenarios | Classification | Evidence |
| --- | --- | --- |
| Normal OPD billing, Reception collection, registration fees | Partially Implemented | One Reception-attributed fixture reconciles once. Exact appointment, actual Reception cashier transfer, configured registration fee and Doctor queue handoff were not verified across portals. |
| Pharmacy counter, Laboratory, Imaging, Emergency and IPD pharmacy billing | Partially Implemented | Local order capture, emergency case and existing charge sources exercised. Independent production feeds and counter settlement remain open. |
| Emergency-to-IPD and IPD admission deposits, running bills and interim invoices | Implemented and Tested | Local emergency link preserves references. Advance allocation, bed/charge reconciliation and separate interim liability tested. |
| Final Discharge Billing | Partially Implemented | Clinical approval, final invoice, advance/remittance/payment and financial clearance covered in unit tests. Clinical discharge completion depends on the upstream workflow. |
| Medicine returns and credit, surgery and estimated vs actual procedure charges | Partially Implemented | Linked credit and refund paths tested. Inventory return reconciliation, authorized theatre estimates and actual-cost matching remain missing. |
| Insurance / TPA | Partially Implemented | Preparation, documented local decisions, partial approvals, settlement and write-off tested. External eligibility, TPA exchange and correction/resubmission are not fully verified. |
| Department collections, patient ledger, invoice/payment/outstanding | Implemented and Tested | Targeted local calculations reconcile. Mixed-department settlement allocation requires authoritative rules. |
| Invoice and receipt preview | Partially Implemented | Browser invoice workflow and local receipt references exercised. All print, share and PDF paths were not repeated. |
| Refunds and credit notes | Implemented and Tested | Independent approval, accounting and duplicate prevention covered locally. |
| Cashier/counter, deposits and daily reconciliation | Partially Implemented | Shift attribution and manager closing tested. Deposit movement arithmetic tested. No live bank file or physical count validation. |
| Role-based permission, online activity and leave | Implemented and Tested | Executive and manager checks, no self-approval, availability intervals and leave scheduling handoff tested locally. |

## Functional checks and files

- Browser opened all 15 destinations and 53 main tab controls. Checked Marcus's ledger and failed payment modal, the insurer partial approval preview, and the emergency discharge row. No application console errors were captured in that sweep. Original screenshot overlay, individual controls, final print results and every filter/export combination remain **Not Verified**.
- `node --test tests/billing-workflows.test.js` checks 18 workflows. Its automated tests also cover advances, refunds, receipts, duplicate invoices, authorization, voids, staff availability and leave. JavaScript syntax was checked.
- Changes in this pass are in `css/pages.css`, `js/store.js`, `js/pages/billing-workspace.js`, `js/pages/cash-management.js`, `js/pages/insurance-claims.js`, `js/pages/invoices.js`, `js/pages/payments-receipts.js`, `server.js`, and `tests/billing-workflows.test.js`.

