/**
 * MEDORA HEALTHCARE ECOSYSTEM — END-TO-END NAVIGATION & CONTEXT PRESERVATION TEST
 * File: s:\medora\nav_e2e_test.js
 *
 * Covers Global Back Navigation, Context Preservation, Unsaved Changes Guard,
 * Multi-Step Overlays, Browser Back/Forward, and Post-Logout Route Protection
 * across all 4 portals (Nurse, Laboratory, HR & Payroll, Medical Director).
 *
 * Latest Verified Run Summary (Headless Chrome via Playwright, Exit Code: 0):
 * - Total Checks Executed: 34 / 34 PASSED (0 Failed, 0 Uncaught Page Errors)
 * - Nurse Portal:            11 / 11 PASSED
 * - Laboratory Portal:        9 / 9  PASSED
 * - HR & Payroll Portal:      8 / 8  PASSED
 * - Medical Director Portal:  6 / 6  PASSED
 * (Full per-assertion JSON results are appended at the bottom of this file.)
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("C:/Users/Smit/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright");

const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

function startServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let filePath = path.join(rootDir, reqPath === "/" ? "index.html" : reqPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

(async () => {
  const { server, port } = await startServer("s:\\medora");
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true
  });

  const results = {};
  const assert = (name, cond, detail = "") => {
    results[name] = { pass: Boolean(cond), detail };
    if (!cond) console.error("FAIL [" + name + "]:", detail);
  };

  try {
    // =========================================================================
    // 1. NURSE PORTAL SCENARIOS (1, 2, 7, 9, 10 + Root Dashboard no Back)
    // =========================================================================
    {
      const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${port}/nurse-portal/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(200);

      // Root dashboard hides back button
      const dashBackCount = await page.locator("#globalBackBtn").count();
      assert("NUR_ROOT_DASH_NO_BACK", dashBackCount === 0, "dashBackCount=" + dashBackCount);

      // Scenario 1: Today's Tasks -> Patient Details -> Record Vitals -> Back -> Patient Details -> Today's Tasks
      await page.evaluate(() => Navigation.navigateTo("tasks-inpatient", { tab: "tasks" }));
      await page.waitForTimeout(150);
      await page.evaluate(() => { TasksModule.taskTypeFilter = "Routine"; Navigation.refresh(); });
      await page.waitForTimeout(100);
      await page.evaluate(() => Navigation.navigateTo("patient-detail", { id: "PT-1001" }));
      await page.waitForTimeout(150);
      await page.evaluate(() => Navigation.navigateTo("clinical-care", { tab: "vitals", patientId: "PT-1001" }));
      await page.waitForTimeout(150);

      const backOnVitals = await page.locator("#globalBackBtn").innerText();
      assert("NUR_VITALS_BACK_TO_PT_LABEL", backOnVitals.includes("Patient Details"), backOnVitals);

      // Scenario 7: Edit vitals without saving -> Click Back -> "You have unsaved changes." + Save Draft and Go Back
      await page.fill("#vitalSystolic", "138");
      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const dirtyText = await page.locator("#modalBody").innerText();
      assert("DIRTY_MODAL_PROMPT", dirtyText.includes("You have unsaved changes."), dirtyText);
      const hasSaveDraftBtn = await page.locator("#modalFooter button", { hasText: "Save Draft and Go Back" }).count();
      assert("DIRTY_HAS_SAVE_DRAFT", hasSaveDraftBtn === 1, "hasSaveDraftBtn=" + hasSaveDraftBtn);

      // Click Continue Editing -> stays on Vitals with 138 intact
      await page.locator("#modalFooter button", { hasText: "Continue Editing" }).click();
      await page.waitForTimeout(100);
      const sysStill138 = await page.inputValue("#vitalSystolic");
      assert("DIRTY_CONTINUE_PRESERVES_INPUT", sysStill138 === "138", sysStill138);

      // Submit vitals cleanly (Scenario 1 & 9 finalized action -> Back does not reverse & does not trigger dirty)
      await page.fill("#vitalDiastolic", "86");
      await page.fill("#vitalPulse", "78");
      await page.fill("#vitalTemp", "98.6");
      await page.fill("#vitalSpO2", "97");
      await page.fill("#vitalResp", "16");
      await page.click("#vitalsForm button[type='submit']");
      await page.waitForTimeout(200);

      await page.click("#globalBackBtn");
      await page.waitForTimeout(200);
      const backToPt = await page.evaluate(() => ({ page: Navigation.currentPage, id: Navigation.currentParams.id }));
      assert("NUR_BACK_TO_PATIENT_DETAIL", backToPt.page === "patient-detail" && backToPt.id === "PT-1001", JSON.stringify(backToPt));

      await page.click("#globalBackBtn");
      await page.waitForTimeout(200);
      const backToTasks = await page.evaluate(() => ({ page: Navigation.currentPage, tab: Navigation.currentTab, filter: TasksModule.taskTypeFilter }));
      assert("NUR_BACK_TO_TASKS_PRESERVED", backToTasks.page === "tasks-inpatient" && backToTasks.tab === "tasks" && backToTasks.filter === "Routine", JSON.stringify(backToTasks));

      // Native Browser Forward then Back works identically
      await page.goForward();
      await page.waitForTimeout(150);
      const fwdPage = await page.evaluate(() => Navigation.currentPage);
      assert("NUR_BROWSER_FORWARD_WORKS", fwdPage === "patient-detail", fwdPage);
      await page.goBack();
      await page.waitForTimeout(150);

      // Scenario 2: Incoming Shift Handover -> View Patient -> Back -> Same Incoming Handover
      await page.evaluate(() => {
        Navigation.navigateTo("shift-handover", { tab: "outgoing" });
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => {
        const st = ShiftHandoverModule.getState();
        const draft = st.handovers[0];
        if (draft && draft.status === "Draft") {
          ShiftHandoverModule.submitHandover(draft.id);
        }
        ShiftHandoverModule.setActiveNurseId("NUR-1042");
        ShiftHandoverModule._currentTab = "incoming";
        Navigation.navigateTo("shift-handover", { tab: "incoming" });
      });
      await page.waitForTimeout(150);
      const hoReviewId = await page.evaluate(() => {
        const st = ShiftHandoverModule.getState();
        const inc = st.handovers.find(h => h.status === "Awaiting Acceptance") || st.handovers[0];
        if (inc) ShiftHandoverModule._activeReviewId = inc.id;
        return ShiftHandoverModule._activeReviewId || (inc && inc.id) || "";
      });
      const viewPtBtn = page.locator("button", { hasText: "View Patient" }).first();
      await viewPtBtn.click();
      await page.waitForTimeout(150);
      const onPtPage = await page.evaluate(() => Navigation.currentPage);
      assert("NUR_HANDOVER_TO_PT", onPtPage === "patient-detail", onPtPage);
      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const backHo = await page.evaluate(() => ({ page: Navigation.currentPage, tab: ShiftHandoverModule._currentTab, reviewId: ShiftHandoverModule._activeReviewId }));
      assert("NUR_BACK_TO_SAME_HANDOVER", backHo.page === "shift-handover" && backHo.tab === "incoming" && backHo.reviewId === hoReviewId, JSON.stringify(backHo));

      assert("NUR_NAV_ZERO_ERRORS", errors.length === 0, errors.join("; "));
      await page.close();
    }

    // =========================================================================
    // 2. LABORATORY PORTAL SCENARIOS (3, 6 modal steps, 8 logout back, 10 tabs)
    // =========================================================================
    {
      const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${port}/laboratory-portal/index.html`, { waitUntil: "networkidle" });
      await page.evaluate(() => Auth.enterWorkspace(DataStore.get().staffAccounts[0], false));
      await page.waitForTimeout(200);

      assert("LAB_ROOT_DASH_NO_BACK", (await page.locator("#globalBackBtn").count()) === 0, "");

      // Scenario 3 & 10: Orders (with search filter & page 2) -> Work Queue -> Orders -> Order Details -> Collect Stage -> Barcode Modal Step -> Back
      await page.evaluate(() => Navigation.navigateTo("orders-queue", { tab: "orders" }));
      await page.waitForTimeout(150);
      await page.evaluate(() => { OrdersSamplesModule.orderFilters.priority = "STAT"; OrdersSamplesModule._orderPage = 1; Navigation.refresh(); });
      await page.waitForTimeout(100);
      await page.evaluate(() => Navigation.navigateTo("orders-queue", { tab: "workqueue" }));
      await page.waitForTimeout(100);
      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const backToOrdersFromWQ = await page.evaluate(() => ({ tab: Navigation.currentTab, priority: OrdersSamplesModule.orderFilters.priority }));
      assert("LAB_TABS_BACK_CONTEXT", backToOrdersFromWQ.tab === "orders" && backToOrdersFromWQ.priority === "STAT", JSON.stringify(backToOrdersFromWQ));

      const targetOrderId = await page.evaluate(() => {
        const o = DataStore.getOrders().find(x => x.status === "Sample Pending" || x.status === "New") || DataStore.getOrders()[0];
        OrdersSamplesModule.orderFilters.priority = "all";
        OrdersSamplesModule.openOrderWorkspace(o.id);
        return o.id;
      });
      await page.waitForTimeout(150);
      await page.evaluate((oid) => OrdersSamplesModule.openOrderWorkspace(oid, "collect"), targetOrderId);
      await page.waitForTimeout(150);
      const labelOnCollect = await page.locator("#globalBackBtn").innerText();
      assert("LAB_COLLECT_BACK_TO_ORDER", labelOnCollect.includes(targetOrderId), labelOnCollect);

      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const restoredStage = await page.evaluate(() => ({ stage: Navigation.currentParams.stage || "", oid: Navigation.currentParams.workspaceOrderId }));
      assert("LAB_RETURN_TO_ORDER_DETAILS", restoredStage.oid === targetOrderId && restoredStage.stage === "", JSON.stringify(restoredStage));

      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const restoredOrders = await page.evaluate(() => ({ page: Navigation.currentPage, ws: Navigation.currentParams.workspaceOrderId || "" }));
      assert("LAB_RETURN_TO_ORDERS_LIST", restoredOrders.page === "orders-queue" && restoredOrders.ws === "", JSON.stringify(restoredOrders));

      // Modal step Back check: Order Drawer / Chain of custody -> Print Label (pushStep:true -> Back returns to previous modal!)
      await page.evaluate(() => {
        const s = DataStore.get().samples[0];
        if (s) OrdersSamplesModule.openSampleHistoryModal(s.id);
      });
      await page.waitForTimeout(100);
      await page.locator("#modalFooter button", { hasText: "Print Label" }).click();
      await page.waitForTimeout(100);
      const hasModalStepBack = await page.locator("#modalStepBackBtn").count();
      assert("LAB_MODAL_STEP_BACK_PRESENT", hasModalStepBack === 1, "hasModalStepBack=" + hasModalStepBack);
      await page.click("#modalStepBackBtn");
      await page.waitForTimeout(100);
      const modalTitleBack = await page.locator("#modalTitle").innerText();
      assert("LAB_MODAL_STEP_BACK_RESTORED", modalTitleBack.includes("Sample") || modalTitleBack.includes("Lifecycle"), modalTitleBack);
      await page.evaluate(() => App.closeModal());

      // Scenario 8: Sign Out -> Browser Back must NOT expose protected screen
      await page.evaluate(() => Auth.logout());
      await page.waitForTimeout(150);
      await page.goBack();
      await page.waitForTimeout(150);
      const authGateVisible = await page.evaluate(() => !document.getElementById("authGate").classList.contains("hidden") && document.getElementById("appShell").classList.contains("hidden"));
      assert("LAB_LOGOUT_BLOCKS_BROWSER_BACK", authGateVisible, "authGateVisible=" + authGateVisible);

      assert("LAB_NAV_ZERO_ERRORS", errors.length === 0, errors.join("; "));
      await page.close();
    }

    // =========================================================================
    // 3. HR & PAYROLL PORTAL SCENARIOS (4, 5, 6 drawer chain, ESS no Back, 8 logout)
    // =========================================================================
    {
      const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${port}/hr-payroll-portal/index.html`, { waitUntil: "networkidle" });
      await page.evaluate(() => Auth.enterWorkspace(DataStore.get().adminAccounts[0], false));
      await page.waitForTimeout(200);

      // Scenario 4: Staff Directory filtered ("Nursing", "Active", Page 2/5 with extra seed) -> navigate away / open employee -> Back preserves filters & page!
      await page.evaluate(() => {
        const db = DataStore.get();
        const base = db.staffRecords.find(s => s.facility === DataStore.getActiveFacility()) || db.staffRecords[0];
        for (let i = 1; i <= 40; i++) {
          db.staffRecords.push(Object.assign({}, base, {
            id: "EMP-NAV-" + i,
            mpiId: "MPI-NAV-" + i,
            fullName: "Nursing Test Staff " + i,
            department: "Nursing",
            status: "Active"
          }));
        }
        Navigation.navigateTo("staff");
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => {
        StaffLicencesModule.staffState.department = "Nursing";
        StaffLicencesModule.staffState.status = "Active";
        StaffLicencesModule.staffState.page = 5;
        Navigation.refresh();
      });
      await page.waitForTimeout(120);
      await page.evaluate(() => Navigation.navigateTo("documents", { staffId: "EMP-NAV-35" }));
      await page.waitForTimeout(150);
      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const restoredStaff = await page.evaluate(() => ({
        page: Navigation.currentPage,
        dept: StaffLicencesModule.staffState.department,
        status: StaffLicencesModule.staffState.status,
        pageNum: StaffLicencesModule.staffState.page
      }));
      assert("HR_STAFF_DIR_PAGE5_FILTERS_PRESERVED", restoredStaff.page === "staff" && restoredStaff.dept === "Nursing" && restoredStaff.status === "Active" && restoredStaff.pageNum === 5, JSON.stringify(restoredStaff));

      // Pending Leave -> Leave Drawer -> Inspect Employee Drawer -> Documents -> Back -> Employee Drawer + Pending Leave!
      await page.evaluate(() => Navigation.navigateTo("leave", { tab: "requests" }));
      await page.waitForTimeout(150);
      await page.evaluate(() => {
        RosteringAttendanceLeaveModule.leaveState.status = "Pending";
        Navigation.refresh();
        const lv = DataStore.get().leaveRequests.find(l => l.status === "Pending") || DataStore.get().leaveRequests[0];
        RosteringAttendanceLeaveModule.openLeaveApprovalDrawer(lv.id);
      });
      await page.waitForTimeout(150);
      await page.locator("#hrDrawerBody button", { hasText: "Inspect Employee Details" }).click();
      await page.waitForTimeout(150);
      const hasDrawerBack = await page.locator("#drawerStepBackBtn").count();
      assert("HR_DRAWER_BACK_TO_LEAVE_BTN", hasDrawerBack === 1, "hasDrawerBack=" + hasDrawerBack);
      await page.locator("#hrDrawerBody button", { hasText: /^Documents$/ }).click();
      await page.waitForTimeout(150);
      assert("HR_ON_DOCUMENTS", (await page.evaluate(() => Navigation.currentPage)) === "documents", "");
      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const restoredEmpDrawer = await page.evaluate(() => ({
        page: Navigation.currentPage,
        drawerOpen: !document.getElementById("hrDrawerOverlay").classList.contains("hidden"),
        drawerTitle: document.getElementById("hrDrawerTitle").textContent
      }));
      assert("HR_BACK_TO_EMP_DRAWER_ON_LEAVE", restoredEmpDrawer.page === "leave" && restoredEmpDrawer.drawerOpen && restoredEmpDrawer.drawerTitle.includes("("), JSON.stringify(restoredEmpDrawer));
      await page.evaluate(() => App.closeDrawer());

      // Scenario 5: Multi-step Onboarding Step 1 -> Step 2 -> Back -> Step 1 preserves entered designation & no reverse/loss
      await page.evaluate(() => StaffLicencesModule.openAddStaffModal());
      await page.waitForTimeout(150);
      await page.evaluate(() => {
        const db = DataStore.get();
        StaffLicencesModule.onboarding.mpiId = db.professionalIdentities[0].mpiId;
      });
      await page.fill("#obDesignationInput", "Senior Theatre Nurse");
      await page.locator(".hr-sticky-bar button", { hasText: "Next Step" }).click();
      await page.waitForTimeout(150);
      const onStep2 = await page.evaluate(() => StaffLicencesModule.onboarding.step === 2);
      assert("HR_ONBOARD_STEP2", onStep2, "");
      await page.locator(".hr-sticky-bar button", { hasText: "Back" }).click();
      await page.waitForTimeout(150);
      const step1Desig = await page.inputValue("#obDesignationInput");
      assert("HR_ONBOARD_BACK_PRESERVES_INPUT", step1Desig === "Senior Theatre Nurse", step1Desig);
      await page.evaluate(() => Navigation.clearDirty());

      // Logout back block (from a protected sub-route)
      await page.evaluate(() => Navigation.navigateTo("approvals"));
      await page.waitForTimeout(100);
      await page.evaluate(() => Auth.logout());
      await page.waitForTimeout(100);
      await page.goBack();
      await page.waitForTimeout(150);
      assert("HR_LOGOUT_BLOCKS_BACK", await page.evaluate(() => !document.getElementById("authGate").classList.contains("hidden")), "");

      assert("HR_NAV_ZERO_ERRORS", errors.length === 0, errors.join("; "));
      await page.close();
    }

    // =========================================================================
    // 4. MEDICAL DIRECTOR PORTAL SCENARIOS (6 Supporting Docs -> Approval -> Dashboard, 8 Logout)
    // =========================================================================
    {
      const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${port}/medical-director-portal/index.html`, { waitUntil: "networkidle" });
      await page.evaluate(() => {
        const u = DataStore.get().directorAccounts[0];
        sessionStorage.setItem(Auth.SESSION_KEY, JSON.stringify({ id: u.id, role: u.role, mfaVerified: true, loginAt: new Date().toISOString() }));
        Auth.enterWorkspace(u, false);
      });
      await page.waitForTimeout(200);

      assert("MDIR_ROOT_DASH_NO_BACK", (await page.locator("#globalBackBtn").count()) === 0, "");

      // Scenario 6: Dashboard -> Clinical Approval -> Supporting Evidence -> Back -> Clinical Approval -> Dashboard
      const reqId = await page.evaluate(() => {
        const req = DataStore.get().clinicalApprovals.find(r => (r.details?.supportingDocs || []).length > 0);
        Navigation.navigateTo("approvals", { requestId: req.id });
        return req.id;
      });
      await page.waitForTimeout(150);
      const docBtn = page.locator("button", { hasText: ".pdf" }).or(page.locator("button[onclick*='docIdx']")).first();
      await docBtn.click();
      await page.waitForTimeout(150);
      const docBackLbl = await page.locator("#globalBackBtn").innerText();
      assert("MDIR_DOC_BACK_TO_APPROVAL_LABEL", docBackLbl.includes(reqId), docBackLbl);

      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const backToApproval = await page.evaluate(() => ({ page: Navigation.currentPage, reqId: Navigation.currentParams.requestId, docIdx: Navigation.currentParams.docIdx }));
      assert("MDIR_BACK_TO_APPROVAL_WORKSPACE", backToApproval.page === "approvals" && backToApproval.reqId === reqId && backToApproval.docIdx === undefined, JSON.stringify(backToApproval));

      await page.click("#globalBackBtn");
      await page.waitForTimeout(150);
      const backToDash = await page.evaluate(() => Navigation.currentPage);
      assert("MDIR_BACK_TO_DASHBOARD", backToDash === "dashboard", backToDash);

      // Logout back block (from a protected sub-route)
      await page.evaluate(() => Navigation.navigateTo("approvals"));
      await page.waitForTimeout(100);
      await page.evaluate(() => Auth.logout());
      await page.waitForTimeout(100);
      await page.goBack();
      await page.waitForTimeout(150);
      assert("MDIR_LOGOUT_BLOCKS_BACK", await page.evaluate(() => !document.getElementById("authGate").classList.contains("hidden")), "");

      assert("MDIR_NAV_ZERO_ERRORS", errors.length === 0, errors.join("; "));
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log(JSON.stringify(results, null, 2));
  const failed = Object.entries(results).filter(([, v]) => !v.pass);
  if (failed.length) {
    console.error("FAILED:", failed.map(([k]) => k).join(", "));
    process.exit(1);
  }
})();

/*
================================================================================
LATEST VERIFIED TEST RUN RESULTS (2026-12-04T18:00:14+05:30)
Command: node s:\medora\nav_e2e_test.js
Exit Code: 0
Total Passed: 34 / 34 (0 Failed, 0 Uncaught Page Errors)
================================================================================
{
  "NUR_ROOT_DASH_NO_BACK": {
    "pass": true,
    "detail": "dashBackCount=0"
  },
  "NUR_VITALS_BACK_TO_PT_LABEL": {
    "pass": true,
    "detail": "Back to Patient Details (Rahul Sharma)"
  },
  "DIRTY_MODAL_PROMPT": {
    "pass": true,
    "detail": "You have unsaved changes. Would you like to save a draft or discard them before leaving this page?"
  },
  "DIRTY_HAS_SAVE_DRAFT": {
    "pass": true,
    "detail": "hasSaveDraftBtn=1"
  },
  "DIRTY_CONTINUE_PRESERVES_INPUT": {
    "pass": true,
    "detail": "138"
  },
  "NUR_BACK_TO_PATIENT_DETAIL": {
    "pass": true,
    "detail": "{\"page\":\"patient-detail\",\"id\":\"PT-1001\"}"
  },
  "NUR_BACK_TO_TASKS_PRESERVED": {
    "pass": true,
    "detail": "{\"page\":\"tasks-inpatient\",\"tab\":\"tasks\",\"filter\":\"Routine\"}"
  },
  "NUR_BROWSER_FORWARD_WORKS": {
    "pass": true,
    "detail": "patient-detail"
  },
  "NUR_HANDOVER_TO_PT": {
    "pass": true,
    "detail": "patient-detail"
  },
  "NUR_BACK_TO_SAME_HANDOVER": {
    "pass": true,
    "detail": "{\"page\":\"shift-handover\",\"tab\":\"incoming\",\"reviewId\":\"HO-4002\"}"
  },
  "NUR_NAV_ZERO_ERRORS": {
    "pass": true,
    "detail": ""
  },
  "LAB_ROOT_DASH_NO_BACK": {
    "pass": true,
    "detail": ""
  },
  "LAB_TABS_BACK_CONTEXT": {
    "pass": true,
    "detail": "{\"tab\":\"orders\",\"priority\":\"STAT\"}"
  },
  "LAB_COLLECT_BACK_TO_ORDER": {
    "pass": true,
    "detail": "Back to Order Details (ORD-2026-4104)"
  },
  "LAB_RETURN_TO_ORDER_DETAILS": {
    "pass": true,
    "detail": "{\"stage\":\"\",\"oid\":\"ORD-2026-4104\"}"
  },
  "LAB_RETURN_TO_ORDERS_LIST": {
    "pass": true,
    "detail": "{\"page\":\"orders-queue\",\"ws\":\"\"}"
  },
  "LAB_MODAL_STEP_BACK_PRESENT": {
    "pass": true,
    "detail": "hasModalStepBack=1"
  },
  "LAB_MODAL_STEP_BACK_RESTORED": {
    "pass": true,
    "detail": "Sample Chain of Custody — MED-2026-8801-K"
  },
  "LAB_LOGOUT_BLOCKS_BROWSER_BACK": {
    "pass": true,
    "detail": "authGateVisible=true"
  },
  "LAB_NAV_ZERO_ERRORS": {
    "pass": true,
    "detail": ""
  },
  "HR_STAFF_DIR_PAGE5_FILTERS_PRESERVED": {
    "pass": true,
    "detail": "{\"page\":\"staff\",\"dept\":\"Nursing\",\"status\":\"Active\",\"pageNum\":5}"
  },
  "HR_DRAWER_BACK_TO_LEAVE_BTN": {
    "pass": true,
    "detail": "hasDrawerBack=1"
  },
  "HR_ON_DOCUMENTS": {
    "pass": true,
    "detail": ""
  },
  "HR_BACK_TO_EMP_DRAWER_ON_LEAVE": {
    "pass": true,
    "detail": "{\"page\":\"leave\",\"drawerOpen\":true,\"drawerTitle\":\"Pharm. Akosua Boateng (EMP-002)\"}"
  },
  "HR_ONBOARD_STEP2": {
    "pass": true,
    "detail": ""
  },
  "HR_ONBOARD_BACK_PRESERVES_INPUT": {
    "pass": true,
    "detail": "Senior Theatre Nurse"
  },
  "HR_LOGOUT_BLOCKS_BACK": {
    "pass": true,
    "detail": ""
  },
  "HR_NAV_ZERO_ERRORS": {
    "pass": true,
    "detail": ""
  },
  "MDIR_ROOT_DASH_NO_BACK": {
    "pass": true,
    "detail": ""
  },
  "MDIR_DOC_BACK_TO_APPROVAL_LABEL": {
    "pass": true,
    "detail": "Back to Clinical Approval (CAP-2026-101)"
  },
  "MDIR_BACK_TO_APPROVAL_WORKSPACE": {
    "pass": true,
    "detail": "{\"page\":\"approvals\",\"reqId\":\"CAP-2026-101\"}"
  },
  "MDIR_BACK_TO_DASHBOARD": {
    "pass": true,
    "detail": "dashboard"
  },
  "MDIR_LOGOUT_BLOCKS_BACK": {
    "pass": true,
    "detail": ""
  },
  "MDIR_NAV_ZERO_ERRORS": {
    "pass": true,
    "detail": ""
  }
}
================================================================================
*/
