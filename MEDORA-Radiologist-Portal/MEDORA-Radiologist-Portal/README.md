# MEDORA Radiologist Portal

Extract the archive and open **index.html** in Chrome or Edge. Keep its files and the **imaging-ui** folder together. No build step is required.

| Demo sign-in | Value |
|---|---|
| Radiologist | Dr. Karen Zhao, MD |
| Staff ID | RAD-01 |
| Email | karen.zhao@medora.demo |
| Initial password | MedoraDemo2026! |
| Facility | St. Jude Medical Center |

The login form starts with the demo Staff ID and initial password filled in. Choose **Login**. Browser storage holds the demonstration data and, if selected at sign-in, Remember Me. Sign Out clears authentication. A fresh browser profile starts with seed data.

## Clinical demonstration

Open Marcus Vance in Reporting Worklist. In PACS Viewer, switch series or compare the synthetic prior images. Use Report Editor to save a draft, submit for verification, verify, record a simulated signature, and finalize. Final Reports includes PDF and print actions and a versioned amendment workflow. Critical Findings tracks notification, communication, and acknowledgment separately.

Consent Management displays relevant Imaging consent records and records scoped requests in Pending status. A separate authorized decision with matching requester, department, patient, encounter, order, examination, category, and valid expiry is required to display protected historical data. The Radiologist interface has no control for granting that decision. Procedure consent and clinical history access are separate. Help & Support contains searchable guidance and local support ticket history. My Availability & Leave records pending leave requests.

## Reference and integration

The corrected portal directly reuses the original Imaging Portal's design tokens, CSS stylesheets, and outline icons. Its sidebar, top bar, summary cards, authentication, settings, tables, and dialogs use those reference components. Doctor and Reception were inspected as secondary references. Other portal source projects were read only.

The included fictional Imaging handoff snapshot subset supplies consent, identity, encounter, and clinician references. The existing Radiologist demo study statuses and reporting transitions are retained for the requested regression workflow. The Imaging snapshot and the Radiologist demonstration can represent different workflow moments for the same study.

The Radiologist same-origin store key is `medora.imaging-reporting.v1`. The browser reacts to compatible shared-store changes. The separate Imaging demo uses its own storage schema, so live exchange requires a compatible shared service or adapter. The viewer uses synthetic, non-diagnostic images. Authentication, signatures, communication, support, leave and clinical access are local demonstrations. Use demonstration data only.

See **REQUIREMENT-COVERAGE.md** for the visual comparison and the browser regression results.

