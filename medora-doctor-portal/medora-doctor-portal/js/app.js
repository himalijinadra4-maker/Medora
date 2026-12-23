/**
 * MEDORA DOCTOR PORTAL — MAIN APPLICATION CONTROLLER
 * Initializes authentication, routing registry, shell layout, registration, onboarding, and global listeners.
 */

window.MedoraApp = (function() {
  'use strict';

  // Demo Physician Credentials
  const DEMO_CREDENTIALS = {
    username: 'MD-684920-IL',
    email: 'sarah.bennett@stjude-health.org',
    password: 'Doctor2026!'
  };

  let onboardingCurrentStep = 1;
  let onboardingDraft = {};

  function init() {
    registerAllRoutes();
    MedoraRouter.init();

    // The application must initially display the Login screen unless already actively authenticated with completed onboarding
    const hash = window.location.hash;
    if (hash === '#register') {
      renderRegister();
    } else if (hash === '#onboarding') {
      renderOnboarding(onboardingCurrentStep);
    } else if (MedoraStore.isAuthenticated() && MedoraStore.isDoctorOnboarded() && hash !== '#auth') {
      if (!hash || hash === '#' || hash === '#/') {
        window.location.hash = '#dashboard';
      }
      renderAuthenticatedApp();
    } else {
      window.location.hash = '#auth';
      renderAuth();
    }

    // Subscribe to store updates for reactive critical banner, theme, sidebar & badges
    MedoraStore.subscribe((event, data) => {
      if (event === 'facility-change' || event === 'alerts-updated' || event === 'appointments-updated' || event === 'escalations-updated' || event === 'billing-updated' || event === 'settings-updated') {
        const topbarContainer = document.getElementById('topbar-container');
        const sidebarContainer = document.getElementById('app-sidebar');
        if (MedoraStore.isAuthenticated()) {
          if (event === 'facility-change' || event === 'settings-updated' || event === 'billing-updated' || event === 'appointments-updated') {
            if (event === 'facility-change') {
              MedoraComponents.applyFacilityTheme(MedoraStore.getActiveFacility());
            }
            if (sidebarContainer) {
              MedoraComponents.renderSidebar(sidebarContainer);
              if (MedoraRouter.updateActiveSidebar && MedoraRouter.getCurrentRoute) {
                MedoraRouter.updateActiveSidebar(MedoraRouter.getCurrentRoute() || 'dashboard');
              }
            }
          }
          if (topbarContainer) {
            MedoraComponents.renderTopBar(topbarContainer);
            MedoraComponents.renderCriticalAlertBanner();
          }
        }
      }
    });
  }

  // Register all routes
  function registerAllRoutes() {
    MedoraRouter.register('dashboard', (c, p) => DashboardPage.render(c, p));
    MedoraRouter.register('appointments', (c, p) => AppointmentsPage.render(c, p));
    MedoraRouter.register('patients', (c, p) => PatientsPage.render(c, p));
    MedoraRouter.register('patients/chart', (c, p) => PatientsPage.render(c, p));
    MedoraRouter.register('consultations', (c, p) => PatientsPage.render(c, Object.assign({}, p, { tab: 'consultations' })));
    MedoraRouter.register('consultations/workspace', (c, p) => ConsultationsPage.render(c, p));
    MedoraRouter.register('prescriptions', (c, p) => PrescriptionsPage.render(c, p));
    MedoraRouter.register('diagnostic-orders', (c, p) => DiagnosticsPage.render(c, p));
    MedoraRouter.register('care-management', (c, p) => CareManagementPage.render(c, p));
    MedoraRouter.register('care-management/details', (c, p) => CareManagementPage.render(c, p));
    MedoraRouter.register('tasks-referrals', (c, p) => TasksReferralsPage.render(c, p));
    MedoraRouter.register('telemedicine', (c, p) => {
      if (p && (p.action === 'room' || p.action === 'pre-call' || p.roomId)) {
        TelemedicinePage.render(c, p);
        return;
      }
      PatientsPage.render(c, Object.assign({}, p, { tab: 'telemedicine' }));
    });
    MedoraRouter.register('telemedicine/room', (c, p) => TelemedicinePage.render(c, p));
    MedoraRouter.register('remote-patient-monitoring', (c, p) => RemoteMonitoringPage.render(c, p));
    MedoraRouter.register('remote-patient-monitoring/details', (c, p) => RemoteMonitoringPage.render(c, p));
    MedoraRouter.register('messages-alerts', (c, p) => MessagesPage.render(c, p));
    MedoraRouter.register('messages', (c, p) => MessagesPage.render(c, p));
    MedoraRouter.register('clinical-alerts', (c, p) => ClinicalAlertsPage.render(c, p));
    MedoraRouter.register('consent-management', (c, p) => ConsentManagementPage.render(c, p));
    MedoraRouter.register('consent-management/permissions', (c, p) => ConsentManagementPage.render(c, p));
    MedoraRouter.register('billing-payments', (c, p) => BillingPaymentsPage.render(c, p));
    MedoraRouter.register('reports-analytics', (c, p) => ReportsAnalyticsPage.render(c, p));
    MedoraRouter.register('settings', (c, p) => SettingsPage.render(c, p));
    MedoraRouter.register('audit-activity', (c, p) => SettingsPage.render(c, Object.assign({}, p, { section: 'audit' })));
    MedoraRouter.register('help-support', (c, p) => SupportPage.render(c, p));
  }

  // =========================================================================
  // 1. STANDALONE LOGIN SCREEN
  // =========================================================================
  function renderAuth() {
    const root = document.getElementById('main-root');
    if (!root) return;

    root.innerHTML = `
      <div id="auth-root" style="min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--app-bg); padding:24px;">
        <div class="auth-wrapper">
          <div class="auth-header">
            <div class="auth-logo-wrap">
              <img src="assets/images/medorea-logo-full.jpg" alt="MEDOREA" class="auth-logo-img" />
            </div>
            <h1 class="auth-title">MEDOREA Doctor Portal</h1>
            <div class="auth-subtitle">Secure Physician Clinical Sign-In</div>
          </div>

          <!-- Convenient Quick Demo Credentials Box -->
          <div class="auth-demo-box">
            <div class="auth-demo-badge">
              ${MedoraComponents.getIcon('sparkles')} <span>Fast Demo Physician Access:</span>
            </div>
            <div style="font-family:monospace; font-size:11.5px; color:#1F2926;">
              License ID: <strong>MD-684920-IL</strong><br>
              Password: <strong>Doctor2026!</strong>
            </div>
          </div>

          <!-- Login Form -->
          <form id="doctor-login-form">
            <div class="form-group" id="group-auth-user">
              <label class="form-label">Medical License ID or Institutional Email <span class="required">*</span></label>
              <input type="text" class="form-control" id="auth-username" value="MD-684920-IL" placeholder="e.g. MD-684920-IL" required />
              <div class="form-error-msg" id="err-auth-user">Invalid physician credentials.</div>
            </div>

            <div class="form-group" id="group-auth-pass">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label class="form-label" style="margin:0;">Password <span class="required">*</span></label>
                <a style="font-size:11.5px; color:var(--mint-text); cursor:pointer; font-weight:500;" id="link-forgot-pass">Forgot Password?</a>
              </div>
              <div style="position:relative;">
                <input type="password" class="form-control" id="auth-password" value="Doctor2026!" placeholder="Enter password" required />
                <button type="button" id="btn-toggle-show-pass" style="position:absolute; right:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); cursor:pointer; background:none; border:none;">
                  ${MedoraComponents.getIcon('eye')}
                </button>
              </div>
              <div class="form-error-msg" id="err-auth-pass">Incorrect physician password.</div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="checkbox" id="auth-remember" checked />
                <span>Remember this clinical workstation</span>
              </label>
            </div>

            <div style="display:flex; flex-direction:column; gap:10px;">
              <button type="submit" class="btn btn-primary btn-lg w-full" id="btn-sign-in">
                Sign In to Clinical Workspace
              </button>
              <button type="button" class="btn btn-secondary btn-lg w-full" id="btn-quick-demo">
                ${MedoraComponents.getIcon('check')} Quick Demo One-Click Sign In
              </button>
            </div>
          </form>

          <!-- Sign Up Option for New Doctors -->
          <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border-light); text-align:center; font-size:12.5px;">
            <span style="color:var(--text-secondary);">New to MEDORA Healthcare Network?</span><br>
            <button type="button" class="btn btn-link" id="btn-goto-signup" style="margin-top:6px; font-weight:600; color:var(--mint-text); cursor:pointer; background:none; border:none; text-decoration:underline;">
              Sign Up as New Attending Physician &rarr;
            </button>
          </div>

          <div class="auth-security-note">
            <strong>Demonstration Prototype Notice:</strong><br>
            This portal demonstrates enterprise healthcare workflows. Fictional datasets, simulated verification, and local browser state are provided for evaluation.
          </div>
        </div>
      </div>
    `;

    attachAuthListeners();
  }

  function attachAuthListeners() {
    const form = document.getElementById('doctor-login-form');
    const togglePassBtn = document.getElementById('btn-toggle-show-pass');
    const passInput = document.getElementById('auth-password');
    const forgotLink = document.getElementById('link-forgot-pass');
    const quickDemoBtn = document.getElementById('btn-quick-demo');
    const signupBtn = document.getElementById('btn-goto-signup');

    if (togglePassBtn && passInput) {
      let isShown = false;
      togglePassBtn.onclick = () => {
        isShown = !isShown;
        passInput.type = isShown ? 'text' : 'password';
        togglePassBtn.innerHTML = isShown ? MedoraComponents.getIcon('eyeOff') : MedoraComponents.getIcon('eye');
      };
    }

    if (forgotLink) {
      forgotLink.onclick = () => {
        MedoraComponents.openModal({
          title: 'Physician Password Recovery Simulation',
          bodyHtml: `
            <p style="font-size:13px; color:var(--text-secondary); margin-bottom:14px;">
              Enter your registered medical license or institutional email to receive a secure recovery code via your verified hospital pager/mobile device.
            </p>
            <div class="form-group">
              <label class="form-label">Medical License ID</label>
              <input type="text" class="form-control" id="recovery-id" value="MD-684920-IL" />
            </div>
          `,
          footerHtml: `
            <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
            <button class="btn btn-primary" id="btn-send-recovery">Send Recovery Token</button>
          `,
          onRender: (overlay) => {
            overlay.querySelector('#btn-send-recovery').onclick = () => {
              MedoraComponents.closeModal();
              MedoraComponents.showToast('Recovery link sent to sarah.bennett@stjude-health.org (Simulated).', 'success');
            };
          }
        });
      };
    }

    if (quickDemoBtn) {
      quickDemoBtn.onclick = () => {
        loginSuccess(MedoraData.doctorProfile);
      };
    }

    if (signupBtn) {
      signupBtn.onclick = () => {
        window.location.hash = '#register';
        renderRegister();
      };
    }

    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const userInput = document.getElementById('auth-username').value.trim();
        const passInputVal = document.getElementById('auth-password').value;

        // Fictional authentication check
        const isDemo = userInput === DEMO_CREDENTIALS.username || userInput === DEMO_CREDENTIALS.email;
        const currentDoc = MedoraStore.getDoctorProfile();
        const isRegistered = currentDoc && (userInput === currentDoc.license || userInput === currentDoc.email);

        if (isDemo || isRegistered || userInput.length >= 3) {
          const doc = isDemo ? MedoraData.doctorProfile : currentDoc;
          if (doc && doc.onboardingCompleted === false) {
            window.location.hash = '#onboarding';
            renderOnboarding(doc.onboardingStep || 1);
          } else {
            loginSuccess(doc || MedoraData.doctorProfile);
          }
        } else {
          document.getElementById('group-auth-pass').classList.add('has-error');
          MedoraComponents.showToast('Invalid credentials. Use demo credentials MD-684920-IL / Doctor2026!', 'error');
        }
      };
    }
  }

  function loginSuccess(doctor) {
    MedoraStore.setAuthenticated(true);
    MedoraStore.addAuditLog({
      user: doctor.name,
      action: 'Physician Secure Sign-In',
      module: 'Authentication',
      record: 'Session Active',
      status: 'Success',
      details: 'Physician authenticated into clinical portal.'
    });
    window.location.hash = '#dashboard';
    renderAuthenticatedApp();
    MedoraComponents.showToast(`Welcome back, ${doctor.name}!`, 'success');
  }

  // =========================================================================
  // 2. DOCTOR REGISTRATION SCREEN
  // =========================================================================
  function renderRegister() {
    const root = document.getElementById('main-root');
    if (!root) return;

    root.innerHTML = `
      <div id="auth-root" style="min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--app-bg); padding:24px;">
        <div class="auth-wrapper" style="max-width:520px;">
          <div class="auth-header">
            <div class="auth-logo-wrap">
              <img src="assets/images/medorea-logo-full.jpg" alt="MEDOREA" class="auth-logo-img" />
            </div>
            <h1 class="auth-title">Doctor Registration</h1>
            <div class="auth-subtitle">Create a New Attending Physician Account</div>
          </div>

          <form id="doctor-signup-form">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label">Full Legal Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-name" value="Dr. Alex Rivera" placeholder="e.g. Dr. Alex Rivera" required />
              </div>
              <div class="form-group">
                <label class="form-label">Medical Specialization <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-specialty" value="General Internal Medicine" placeholder="e.g. Internal Medicine" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label">Medical License ID <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-license" value="MD-928410-IL" placeholder="e.g. MD-928410-IL" required />
              </div>
              <div class="form-group">
                <label class="form-label">State Registration No. <span class="required">*</span></label>
                <input type="text" class="form-control" id="reg-regno" value="MED-IL-2026-4819" placeholder="e.g. MED-IL-2026-4819" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Institutional / Professional Email <span class="required">*</span></label>
              <input type="email" class="form-control" id="reg-email" value="alex.rivera@stjude-health.org" placeholder="e.g. alex.rivera@stjude-health.org" required />
            </div>

            <div class="form-group">
              <label class="form-label">Primary Hospital or Clinic <span class="required">*</span></label>
              <input type="text" class="form-control" id="reg-hospital" value="St. Jude Medical Center" required />
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label">Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reg-pass" value="Doctor2026!" required />
              </div>
              <div class="form-group">
                <label class="form-label">Confirm Password <span class="required">*</span></label>
                <input type="password" class="form-control" id="reg-pass-confirm" value="Doctor2026!" required />
              </div>
            </div>

            <div style="margin-bottom:18px;">
              <label style="display:flex; align-items:flex-start; gap:8px; font-size:12px; cursor:pointer;">
                <input type="checkbox" id="reg-agree" checked style="margin-top:2px;" required />
                <span style="color:var(--text-secondary);">
                  I certify that I am a licensed healthcare professional and agree to MEDORA clinical credential verification protocols.
                </span>
              </label>
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full">
              Create Account & Start Onboarding &rarr;
            </button>
          </form>

          <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border-light); text-align:center; font-size:12.5px;">
            <span style="color:var(--text-secondary);">Already have an account?</span>
            <button type="button" class="btn btn-link" id="btn-back-login" style="margin-left:4px; font-weight:600; color:var(--mint-text); cursor:pointer; background:none; border:none; text-decoration:underline;">
              Sign In
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-back-login').onclick = () => {
      window.location.hash = '#auth';
      renderAuth();
    };

    document.getElementById('doctor-signup-form').onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const specialty = document.getElementById('reg-specialty').value.trim();
      const license = document.getElementById('reg-license').value.trim();
      const regno = document.getElementById('reg-regno').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const hospital = document.getElementById('reg-hospital').value.trim();

      onboardingDraft = {
        name,
        specialty,
        license,
        registrationNumber: regno,
        email,
        institutionalEmail: email,
        hospital,
        council: 'Illinois State Medical Board',
        title: 'Attending Physician',
        qualifications: 'MD, FACP',
        experience: '8 Years Clinical Practice',
        phone: '+1 (312) 555-4920',
        professionalPhone: '+1 (312) 555-4920',
        onboardingCompleted: false,
        licenseVerificationStatus: 'Pending Verification',
        medoraVerificationStatus: 'Pending Verification'
      };

      MedoraStore.registerDoctor(onboardingDraft);
      MedoraComponents.showToast('Account initialized! Please complete professional onboarding.', 'info');
      window.location.hash = '#onboarding';
      renderOnboarding(1);
    };
  }

  // =========================================================================
  // 3. 4-STEP DOCTOR ONBOARDING WIZARD
  // =========================================================================
  function renderOnboarding(step = 1) {
    onboardingCurrentStep = step;
    const root = document.getElementById('main-root');
    if (!root) return;

    const doc = MedoraStore.getDoctorProfile() || onboardingDraft;

    root.innerHTML = `
      <div style="min-height:100vh; background:var(--app-bg); padding:24px 16px;">
        <div class="onboarding-wrapper">
          <div class="onboarding-header">
            <div class="auth-logo-wrap" style="margin-bottom:10px;">
              <img src="assets/images/medorea-logo-full.jpg" alt="MEDOREA" class="auth-logo-img" style="height:40px;" />
            </div>
            <h1 style="font-size:20px; font-weight:700; color:var(--text-primary);">Doctor Registration & Onboarding</h1>
            <div style="font-size:12.5px; color:var(--text-secondary); margin-top:2px;">
              Complete your professional clinical profile and verify credentials to activate your MEDORA workspace
            </div>
          </div>

          <!-- 4-Step Stepper Header -->
          <div class="onboarding-stepper">
            <div class="onboarding-step-indicator ${step === 1 ? 'active' : (step > 1 ? 'completed' : '')}">
              <span class="step-num">${step > 1 ? '✓' : '1'}</span>
              <span>1. Personal Info</span>
            </div>
            <span style="color:var(--border-color);">→</span>
            <div class="onboarding-step-indicator ${step === 2 ? 'active' : (step > 2 ? 'completed' : '')}">
              <span class="step-num">${step > 2 ? '✓' : '2'}</span>
              <span>2. Professional Info</span>
            </div>
            <span style="color:var(--border-color);">→</span>
            <div class="onboarding-step-indicator ${step === 3 ? 'active' : (step > 3 ? 'completed' : '')}">
              <span class="step-num">${step > 3 ? '✓' : '3'}</span>
              <span>3. Document Verification</span>
            </div>
            <span style="color:var(--border-color);">→</span>
            <div class="onboarding-step-indicator ${step === 4 ? 'active' : ''}">
              <span class="step-num">4</span>
              <span>4. Schedule & Availability</span>
            </div>
          </div>

          <!-- Step Body Container -->
          <div id="onboarding-step-content">
            ${getOnboardingStepHtml(step, doc)}
          </div>
        </div>
      </div>
    `;

    attachOnboardingStepListeners(step);
  }

  function getOnboardingStepHtml(step, doc) {
    if (step === 1) {
      // Step 1: Personal Information
      return `
        <form id="onboarding-step1-form">
          <div style="display:flex; align-items:center; gap:18px; margin-bottom:20px; padding:14px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px;">
            <div style="width:64px; height:64px; border-radius:50%; background:#272A28; color:#fff; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700;">
              AR
            </div>
            <div>
              <div style="font-size:13.5px; font-weight:600; color:var(--text-primary); margin-bottom:4px;">Profile Photograph</div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-bottom:8px;">Upload a professional medical headshot for patient identification (JPG or PNG, max 5MB).</div>
              <input type="file" id="onb-photo" accept="image/*" style="font-size:12px;" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Full Legal Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-name" value="${doc.name || 'Dr. Alex Rivera'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Date of Birth <span class="required">*</span></label>
              <input type="date" class="form-control" id="onb-dob" value="${doc.dob || '1988-09-14'}" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Gender <span class="required">*</span></label>
              <select class="form-control" id="onb-gender">
                <option value="Female">Female</option>
                <option value="Male" selected>Male</option>
                <option value="Non-Binary">Non-Binary</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Primary Contact Number <span class="required">*</span></label>
              <input type="tel" class="form-control" id="onb-phone" value="${doc.phone || '+1 (312) 555-4920'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Alternative Contact Number</label>
              <input type="tel" class="form-control" id="onb-altphone" value="${doc.altPhone || '+1 (312) 555-4921'}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Email Address <span class="required">*</span></label>
            <input type="email" class="form-control" id="onb-email" value="${doc.email || 'alex.rivera@medora-health.org'}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Residential Address <span class="required">*</span></label>
            <input type="text" class="form-control" id="onb-address" value="${doc.address || '482 W Huron St, Apt 902'}" required />
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Country <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-country" value="${doc.country || 'United States'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">State or Region <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-state" value="${doc.state || 'Illinois'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">City <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-city" value="${doc.city || 'Chicago'}" required />
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:24px; padding-top:16px; border-top:1px solid var(--border-light);">
            <button type="submit" class="btn btn-primary btn-lg">
              Continue to Professional Information &rarr;
            </button>
          </div>
        </form>
      `;
    } else if (step === 2) {
      // Step 2: Professional Information
      return `
        <form id="onboarding-step2-form">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Medical Registration Number <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-regno" value="${doc.registrationNumber || 'MED-IL-2026-4819'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Medical License ID <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-license" value="${doc.license || 'MD-928410-IL'}" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Medical Council or Licensing Authority <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-council" value="${doc.council || 'Illinois State Medical Board'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Medical Specialization <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-specialty" value="${doc.specialty || 'General Internal Medicine'}" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Hospital Department <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-dept" value="${doc.department || 'Department of Medicine'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Designation <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-title" value="${doc.title || 'Attending Physician'}" required />
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Medical Qualifications <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-qual" value="${doc.qualifications || 'MD (Northwestern Feinberg), FACP'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Years of Clinical Experience <span class="required">*</span></label>
              <input type="text" class="form-control" id="onb-exp" value="${doc.experience || '8 Years Clinical Practice'}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Hospital or Clinic Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="onb-hosp" value="${doc.hospital || 'St. Jude Medical Center'}" required />
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Institutional Email Address <span class="required">*</span></label>
              <input type="email" class="form-control" id="onb-inst-email" value="${doc.institutionalEmail || doc.email || 'alex.rivera@stjude-health.org'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Contact Number <span class="required">*</span></label>
              <input type="tel" class="form-control" id="onb-prof-phone" value="${doc.professionalPhone || doc.phone || '+1 (312) 555-4920'}" required />
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; margin-top:24px; padding-top:16px; border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-secondary" onclick="MedoraApp.renderOnboarding(1)">
              &larr; Back to Personal Info
            </button>
            <button type="submit" class="btn btn-primary btn-lg">
              Continue to Document Upload &rarr;
            </button>
          </div>
        </form>
      `;
    } else if (step === 3) {
      // Step 3: Document Upload and Verification
      return `
        <form id="onboarding-step3-form">
          <!-- Verification Status Banner -->
          <div class="verification-status-banner">
            <div>
              <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-bottom:2px;">Institutional Compliance Statuses</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">Uploading documentation queues files for verification. Uploading does not auto-verify credentials.</div>
            </div>
            <div style="display:flex; gap:10px;">
              <div style="text-align:right;">
                <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:600;">License Verification</div>
                <span class="badge" style="background:#FEF3C7; color:#92400E; font-weight:600; margin-top:2px;">Pending Verification</span>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:600;">MEDORA Verification</div>
                <span class="badge" style="background:#FEF3C7; color:#92400E; font-weight:600; margin-top:2px;">Pending Verification</span>
              </div>
            </div>
          </div>

          <!-- Document Upload List -->
          <div style="margin-bottom:20px;">
            <div class="doc-upload-card">
              <div class="doc-info-block">
                <span class="doc-title">1. Medical License Certificate <span class="required">*</span></span>
                <span class="doc-meta">Official state medical board active license certificate (PDF, JPG, PNG)</span>
                <span style="font-size:11px; color:var(--success); margin-top:4px;">Attached: State_License_Rivera_MD.pdf (1.2 MB) · Status: Pending Verification</span>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Previewing State_License_Rivera_MD.pdf in secure viewer.', 'info')">Preview</button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('file-doc-1').click()">Replace</button>
                <input type="file" id="file-doc-1" style="display:none;" />
              </div>
            </div>

            <div class="doc-upload-card">
              <div class="doc-info-block">
                <span class="doc-title">2. Medical Registration Certificate <span class="required">*</span></span>
                <span class="doc-meta">Board of medical examiners permanent registration certificate</span>
                <span style="font-size:11px; color:var(--success); margin-top:4px;">Attached: Medical_Council_Reg_2026.pdf (840 KB) · Status: Pending Verification</span>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Previewing Medical_Council_Reg_2026.pdf', 'info')">Preview</button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('file-doc-2').click()">Replace</button>
                <input type="file" id="file-doc-2" style="display:none;" />
              </div>
            </div>

            <div class="doc-upload-card">
              <div class="doc-info-block">
                <span class="doc-title">3. Qualification Certificates (MD / Specialty) <span class="required">*</span></span>
                <span class="doc-meta">Medical degree diploma, residency completion, and board fellowship certificates</span>
                <span style="font-size:11px; color:var(--success); margin-top:4px;">Attached: Feinberg_MD_Degree_Cert.pdf (2.1 MB) · Status: Pending Verification</span>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Previewing Feinberg_MD_Degree_Cert.pdf', 'info')">Preview</button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('file-doc-3').click()">Replace</button>
                <input type="file" id="file-doc-3" style="display:none;" />
              </div>
            </div>

            <div class="doc-upload-card">
              <div class="doc-info-block">
                <span class="doc-title">4. Identity Verification Document <span class="required">*</span></span>
                <span class="doc-meta">Government-issued identity (Passport, Real ID, or National ID)</span>
                <span style="font-size:11px; color:var(--success); margin-top:4px;">Attached: Passport_Identity_Verified.pdf (920 KB) · Status: Pending Verification</span>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Previewing Passport_Identity_Verified.pdf', 'info')">Preview</button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('file-doc-4').click()">Replace</button>
                <input type="file" id="file-doc-4" style="display:none;" />
              </div>
            </div>

            <div class="doc-upload-card">
              <div class="doc-info-block">
                <span class="doc-title">5. Professional Experience & Privilege Documents</span>
                <span class="doc-meta">Hospital clinical privileges letter, hospital employment certificate</span>
                <span style="font-size:11px; color:var(--text-secondary); margin-top:4px;">Optional supporting documentation for clinical admitting privileges</span>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('file-doc-5').click()">+ Upload File</button>
                <input type="file" id="file-doc-5" style="display:none;" onchange="MedoraComponents.showToast('File selected: ' + this.files[0].name, 'success')" />
              </div>
            </div>
          </div>

          <!-- Rejection & Resubmission Demonstration Box -->
          <div style="background:#FFF8F8; border:1px solid #FECACA; border-radius:8px; padding:12px 14px; margin-bottom:20px; font-size:12px;">
            <div style="font-weight:700; color:var(--critical); margin-bottom:4px;">Verification Compliance Notice (Sample Workflow):</div>
            <div style="color:#7F1D1D; line-height:1.4;">
              If any uploaded credential document is rejected by institutional compliance, doctors receive a notification with the explicit rejection reason (e.g. <em>"Notary seal expired or obscured"</em>) and an immediate one-click resubmission option.
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; margin-top:24px; padding-top:16px; border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-secondary" onclick="MedoraApp.renderOnboarding(2)">
              &larr; Back to Professional Info
            </button>
            <button type="submit" class="btn btn-primary btn-lg">
              Continue to Schedule & Availability &rarr;
            </button>
          </div>
        </form>
      `;
    } else {
      // Step 4: Schedule & Availability
      return `
        <form id="onboarding-step4-form">
          <div style="margin-bottom:18px;">
            <label class="form-label">Available Consultation Days <span class="required">*</span></label>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:6px;">
              ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => `
                <label style="display:flex; align-items:center; gap:6px; padding:6px 12px; border:1px solid var(--border-color); border-radius:6px; background:#fff; cursor:pointer; font-size:12px;">
                  <input type="checkbox" name="onb-days" value="${d}" ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(d) ? 'checked' : ''} />
                  <span>${d}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Consultation Start Time <span class="required">*</span></label>
              <input type="time" class="form-control" id="onb-start-time" value="08:00" required />
            </div>
            <div class="form-group">
              <label class="form-label">Consultation End Time <span class="required">*</span></label>
              <input type="time" class="form-control" id="onb-end-time" value="17:00" required />
            </div>
            <div class="form-group">
              <label class="form-label">Consultation Duration <span class="required">*</span></label>
              <select class="form-control" id="onb-duration">
                <option value="15">15 Minutes</option>
                <option value="30" selected>30 Minutes</option>
                <option value="45">45 Minutes</option>
                <option value="60">60 Minutes</option>
              </select>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
            <div style="padding:12px; border:1px solid var(--border-color); border-radius:6px; background:#FAFBFB;">
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; font-weight:600; cursor:pointer;">
                <input type="checkbox" id="onb-inperson" checked />
                <span>In-Person Consultation Availability</span>
              </label>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px; margin-left:22px;">Permit patients to book face-to-face appointments at assigned hospital clinic suites.</div>
            </div>
            <div style="padding:12px; border:1px solid var(--border-color); border-radius:6px; background:#FAFBFB;">
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; font-weight:600; cursor:pointer;">
                <input type="checkbox" id="onb-tele" checked />
                <span>Teleconsultation Availability</span>
              </label>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px; margin-left:22px;">Enable high-definition virtual video consultation slots for remote encounters.</div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div class="form-group">
              <label class="form-label">Break Timing Window</label>
              <div style="display:flex; gap:8px; align-items:center;">
                <input type="time" class="form-control" id="onb-break-start" value="12:30" />
                <span style="color:var(--text-secondary); font-size:12px;">to</span>
                <input type="time" class="form-control" id="onb-break-end" value="13:30" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Unavailable / Leave Dates</label>
              <input type="text" class="form-control" id="onb-leave" value="2026-12-24 to 2026-12-26 (Holiday Leave)" />
            </div>
          </div>

          <!-- Time Slots List -->
          <div style="margin-bottom:18px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <label class="form-label" style="margin:0;">Configured Consultation Time Slots</label>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-add-slot">+ Add Time Slot</button>
            </div>
            <div id="slots-container" style="display:flex; flex-wrap:wrap; gap:8px; padding:12px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              ${['08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM'].map(s => `
                <span class="slot-badge-chip">
                  <span>${s}</span>
                  <span class="remove-slot" onclick="this.parentElement.remove()">×</span>
                </span>
              `).join('')}
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; margin-top:24px; padding-top:16px; border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-secondary" onclick="MedoraApp.renderOnboarding(3)">
              &larr; Back to Documents
            </button>
            <div style="display:flex; gap:10px;">
              <button type="button" class="btn btn-secondary" id="btn-save-schedule">
                Save Schedule Draft
              </button>
              <button type="submit" class="btn btn-primary btn-lg" id="btn-complete-profile">
                Complete Profile & Access Portal &rarr;
              </button>
            </div>
          </div>
        </form>
      `;
    }
  }

  function attachOnboardingStepListeners(step) {
    if (step === 1) {
      document.getElementById('onboarding-step1-form').onsubmit = (e) => {
        e.preventDefault();
        onboardingDraft.name = document.getElementById('onb-name').value.trim();
        onboardingDraft.dob = document.getElementById('onb-dob').value;
        onboardingDraft.gender = document.getElementById('onb-gender').value;
        onboardingDraft.phone = document.getElementById('onb-phone').value.trim();
        onboardingDraft.altPhone = document.getElementById('onb-altphone').value.trim();
        onboardingDraft.email = document.getElementById('onb-email').value.trim();
        onboardingDraft.address = document.getElementById('onb-address').value.trim();
        onboardingDraft.country = document.getElementById('onb-country').value.trim();
        onboardingDraft.state = document.getElementById('onb-state').value.trim();
        onboardingDraft.city = document.getElementById('onb-city').value.trim();

        MedoraStore.updateDoctorProfile(onboardingDraft);
        renderOnboarding(2);
      };
    } else if (step === 2) {
      document.getElementById('onboarding-step2-form').onsubmit = (e) => {
        e.preventDefault();
        onboardingDraft.registrationNumber = document.getElementById('onb-regno').value.trim();
        onboardingDraft.license = document.getElementById('onb-license').value.trim();
        onboardingDraft.council = document.getElementById('onb-council').value.trim();
        onboardingDraft.specialty = document.getElementById('onb-specialty').value.trim();
        onboardingDraft.department = document.getElementById('onb-dept').value.trim();
        onboardingDraft.title = document.getElementById('onb-title').value.trim();
        onboardingDraft.qualifications = document.getElementById('onb-qual').value.trim();
        onboardingDraft.experience = document.getElementById('onb-exp').value.trim();
        onboardingDraft.hospital = document.getElementById('onb-hosp').value.trim();
        onboardingDraft.institutionalEmail = document.getElementById('onb-inst-email').value.trim();
        onboardingDraft.professionalPhone = document.getElementById('onb-prof-phone').value.trim();

        MedoraStore.updateDoctorProfile(onboardingDraft);
        renderOnboarding(3);
      };
    } else if (step === 3) {
      document.getElementById('onboarding-step3-form').onsubmit = (e) => {
        e.preventDefault();
        renderOnboarding(4);
      };
    } else if (step === 4) {
      const addSlotBtn = document.getElementById('btn-add-slot');
      if (addSlotBtn) {
        addSlotBtn.onclick = () => {
          const newSlotTime = prompt('Enter consultation slot time (e.g. 04:30 PM):', '04:30 PM');
          if (newSlotTime) {
            const container = document.getElementById('slots-container');
            const span = document.createElement('span');
            span.className = 'slot-badge-chip';
            span.innerHTML = `<span>${newSlotTime}</span><span class="remove-slot" onclick="this.parentElement.remove()">×</span>`;
            container.appendChild(span);
          }
        };
      }

      const saveScheduleBtn = document.getElementById('btn-save-schedule');
      if (saveScheduleBtn) {
        saveScheduleBtn.onclick = () => {
          MedoraComponents.showToast('Schedule draft saved successfully.', 'info');
        };
      }

      document.getElementById('onboarding-step4-form').onsubmit = (e) => {
        e.preventDefault();
        const selectedDays = Array.from(document.querySelectorAll('input[name="onb-days"]:checked')).map(cb => cb.value);
        const startTime = document.getElementById('onb-start-time').value;
        const endTime = document.getElementById('onb-end-time').value;
        const duration = parseInt(document.getElementById('onb-duration').value) || 30;
        const inPerson = document.getElementById('onb-inperson').checked;
        const tele = document.getElementById('onb-tele').checked;
        const leave = document.getElementById('onb-leave').value;

        const slotSpans = Array.from(document.querySelectorAll('#slots-container .slot-badge-chip span:first-child'));
        const slots = slotSpans.map(s => s.textContent);

        onboardingDraft.availability = {
          days: selectedDays,
          startTime: startTime,
          endTime: endTime,
          hours: startTime + ' - ' + endTime,
          slotDuration: duration,
          inPerson: inPerson,
          telemedicine: tele,
          leaveDates: [leave],
          timeSlots: slots
        };

        // Complete Onboarding
        MedoraStore.completeOnboarding(onboardingDraft);
        MedoraComponents.showToast(`Professional profile submitted! Welcome, ${onboardingDraft.name}!`, 'success');
        window.location.hash = '#dashboard';
        renderAuthenticatedApp();
      };
    }
  }

  // =========================================================================
  // 4. AUTHENTICATED PORTAL SHELL (Sidebar + Top Bar + Banner + Page Content)
  // =========================================================================
  function renderAuthenticatedApp() {
    const root = document.getElementById('main-root');
    if (!root) return;

    root.innerHTML = `
      <div id="app-root">
        <!-- Reusable Dark Charcoal Sidebar -->
        <aside class="app-sidebar" id="app-sidebar"></aside>

        <!-- Main Column Area -->
        <div class="app-main">
          <!-- Reusable Sticky Top Bar -->
          <div id="topbar-container"></div>

          <!-- Critical Clinical Alert Banner -->
          <div id="critical-alert-banner-container"></div>

          <!-- Scrollable Page Module Content Container -->
          <main class="page-container" id="page-content"></main>
        </div>
      </div>
    `;

    // Apply Active Facility Branding & Render Shell Components
    MedoraComponents.applyFacilityTheme(MedoraStore.getActiveFacility());
    MedoraComponents.renderSidebar(document.getElementById('app-sidebar'));
    MedoraComponents.renderTopBar(document.getElementById('topbar-container'));
    MedoraComponents.renderCriticalAlertBanner();

    // Trigger Initial Page Routing
    MedoraRouter.handleRouteChange();
  }

  function logout() {
    MedoraComponents.confirmDialog(
      'Sign Out of Medora Portal',
      'Are you sure you wish to end your clinical session? Unsaved form drafts may be discarded.',
      'Sign Out',
      () => {
        MedoraStore.addAuditLog({
          user: MedoraStore.getDoctorProfile().name,
          action: 'Physician Sign Out',
          module: 'Authentication',
          record: 'Session Terminated',
          status: 'Success',
          details: 'Physician logged out of workstation.'
        });
        MedoraStore.setAuthenticated(false);
        window.location.hash = '#auth';
        renderAuth();
        MedoraComponents.showToast('You have signed out safely.', 'info');
      }
    );
  }

  return {
    init,
    renderAuth,
    renderRegister,
    renderOnboarding,
    renderAuthenticatedApp,
    logout
  };
})();

// Start application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  MedoraApp.init();
});
