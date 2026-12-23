/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — CENTRALIZED FICTIONAL DATASET
 * Aligned with MEDORA Doctor, Reception, Imaging, and Billing Portals (St. Jude Medical Center).
 * All records, identifiers, clinical masks, and financial figures are synthetic for demonstration.
 */

window.MedoraData = (function() {
  'use strict';

  function getRelDate(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const today = getRelDate(0);
  const yesterday = getRelDate(-1);
  const tomorrow = getRelDate(1);
  const next2Days = getRelDate(2);
  const next5Days = getRelDate(5);
  const past2Days = getRelDate(-2);
  const past4Days = getRelDate(-4);
  const past7Days = getRelDate(-7);

  // Logged-in Facility Administrator (Fictional)
  const adminProfile = {
    name: 'Elena Vance',
    adminId: 'ADM-2026-004',
    designation: 'Facility Administrator',
    assignedRole: 'Facility Administrator',
    email: 'elena.vance@stjude-health.org',
    phone: '+233 30 255 0104',
    assignedHospital: 'St. Jude Medical Center',
    hospitalId: 'st-jude',
    assignedBranchId: 'st-jude',
    authorizedBranches: ['st-jude', 'st-jude-west'],
    accountStatus: 'Active',
    avatar: '',
    mfaEnabled: true,
    lastLogin: `${today} 08:05 AM`
  };

  // Hospital Profile
  const hospitalProfile = {
    id: 'st-jude',
    name: 'St. Jude Medical Center',
    registrationNumber: 'REG-HOSP-2018-0492',
    licenseNumber: 'LIC-MOH-GH-88214',
    licenseExpiry: '2027-12-31',
    accreditation: 'National Healthcare Quality Tier-A (Demonstration)',
    address: '742 Healthcare Blvd, Ridge Main Campus, Accra / Chicago Partner Wing',
    phone: '+233 30 255 0190',
    email: 'administration@stjude-health.org',
    website: 'https://stjude-health.example.org',
    logoDataUrl: '',
    workingHours: {
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      openingTime: '07:00',
      closingTime: '20:00',
      emergency24x7: true,
      appointmentDurationMins: 20
    },
    billingRules: {
      currency: 'GHS',
      taxRatePercent: 5.0,
      requirePreAdmissionDeposit: true,
      dailyBedChargeCutoffHour: '12:00'
    }
  };

  // Authorized Branches (St. Jude Healthcare Group only — unrelated hospitals excluded)
  const branches = [
    {
      id: 'st-jude',
      name: 'St. Jude Medical Center — Ridge Main Campus',
      shortName: 'Ridge Main Campus',
      entityCode: 'ENT-SJMC-01',
      address: '742 Healthcare Blvd, Ridge, Accra',
      phone: '+233 30 255 0190',
      status: 'Active',
      bedCapacity: 120,
      isPrimary: true
    },
    {
      id: 'st-jude-west',
      name: 'St. Jude Outpatient Clinic (West) — Airport West Annex',
      shortName: 'Airport West Annex',
      entityCode: 'ENT-SJOC-02',
      address: '18 Liberation Rd, Airport West, Accra',
      phone: '+233 30 255 0240',
      status: 'Active',
      bedCapacity: 24,
      isPrimary: false
    }
  ];

  const holidays = [
    { id: 'HOL-01', date: `${new Date().getFullYear()}-12-25`, name: 'Christmas Day', scope: 'All Authorized Branches', type: 'Public Holiday' },
    { id: 'HOL-02', date: `${new Date().getFullYear()}-12-26`, name: 'Boxing Day', scope: 'All Authorized Branches', type: 'Public Holiday' },
    { id: 'HOL-03', date: `${new Date().getFullYear() + 1}-01-01`, name: 'New Year Day', scope: 'All Authorized Branches', type: 'Public Holiday' },
    { id: 'HOL-04', date: next5Days, name: 'Annual Facility Safety Audit Day (Half Day OPD)', scope: 'Ridge Main Campus', type: 'Facility Observance' }
  ];

  // Departments
  const departments = [
    { id: 'DEPT-01', name: 'Cardiology', hodStaffId: 'STF-DOC-01', status: 'Active', description: 'Cardiac outpatient clinics, ECG coordination, and inpatient telemetry.', branchId: 'st-jude' },
    { id: 'DEPT-02', name: 'General Medicine', hodStaffId: 'STF-DOC-02', status: 'Active', description: 'Primary adult medicine, chronic disease follow-ups, and general OPD.', branchId: 'st-jude' },
    { id: 'DEPT-03', name: 'Emergency & Trauma', hodStaffId: 'STF-DOC-03', status: 'Active', description: '24/7 acute emergency stabilization, triage, and trauma response.', branchId: 'st-jude' },
    { id: 'DEPT-04', name: 'Pediatrics', hodStaffId: 'STF-DOC-04', status: 'Active', description: 'Pediatric outpatient care, immunizations, and inpatient ward.', branchId: 'st-jude-west' },
    { id: 'DEPT-05', name: 'Laboratory Services', hodStaffId: 'STF-LAB-01', status: 'Active', description: 'Hematology, biochemistry, and microbiology diagnostic processing.', branchId: 'st-jude' },
    { id: 'DEPT-06', name: 'Pharmacy', hodStaffId: 'STF-PHM-01', status: 'Active', description: 'Inpatient and outpatient medication dispensing and inventory control.', branchId: 'st-jude' },
    { id: 'DEPT-07', name: 'Radiology & Imaging', hodStaffId: 'STF-IMG-01', status: 'Active', description: 'X-Ray, Ultrasound, CT, and MRI operational scheduling.', branchId: 'st-jude' },
    { id: 'DEPT-08', name: 'Reception & Admitting', hodStaffId: 'STF-ADM-01', status: 'Active', description: 'Patient registration, front desk, and IPD bed admissions.', branchId: 'st-jude' }
  ];

  // Staff Directory (All Client Categories)
  const staff = [
    {
      id: 'STF-DOC-01', medoraProId: 'MPRO-88410', name: 'Dr. Marcus Vance', role: 'Doctor', category: 'Clinical Staff',
      departmentId: 'DEPT-01', specialty: 'Cardiology', branchId: 'st-jude', status: 'Active', availability: 'Available',
      consultationFee: 250, licenseNumber: 'MDC-GH-44102', licenseStatus: 'Verified', qualifications: 'MD, FACC',
      email: 'marcus.vance@stjude-health.org', phone: '+233 24 555 0101', leaveDates: []
    },
    {
      id: 'STF-DOC-02', medoraProId: 'MPRO-88415', name: 'Dr. Amara Osei', role: 'Doctor', category: 'Clinical Staff',
      departmentId: 'DEPT-02', specialty: 'Internal Medicine', branchId: 'st-jude', status: 'Active', availability: 'Available',
      consultationFee: 180, licenseNumber: 'MDC-GH-45981', licenseStatus: 'Verified', qualifications: 'MBChB, FWACP',
      email: 'amara.osei@stjude-health.org', phone: '+233 24 555 0102', leaveDates: [tomorrow]
    },
    {
      id: 'STF-DOC-03', medoraProId: 'MPRO-88422', name: 'Dr. Kwame Mensah', role: 'Doctor', category: 'Clinical Staff',
      departmentId: 'DEPT-03', specialty: 'Emergency Medicine', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 220, licenseNumber: 'MDC-GH-41209', licenseStatus: 'Verified', qualifications: 'MD, FACEP',
      email: 'kwame.mensah@stjude-health.org', phone: '+233 24 555 0103', leaveDates: []
    },
    {
      id: 'STF-DOC-04', medoraProId: 'MPRO-88430', name: 'Dr. Sofia Patel', role: 'Doctor', category: 'Clinical Staff',
      departmentId: 'DEPT-04', specialty: 'Pediatrics', branchId: 'st-jude-west', status: 'Active', availability: 'On Leave',
      consultationFee: 190, licenseNumber: 'MDC-GH-47812', licenseStatus: 'Verified', qualifications: 'MD, DCH',
      email: 'sofia.patel@stjude-health.org', phone: '+233 24 555 0104', leaveDates: [today, tomorrow]
    },
    {
      id: 'STF-NUR-01', medoraProId: 'MPRO-77102', name: 'Nurse Abena Boateng', role: 'Nurse', category: 'Nursing Staff',
      departmentId: 'DEPT-03', specialty: 'Emergency & Triage Nursing', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 0, licenseNumber: 'NMC-GH-22014', licenseStatus: 'Verified', qualifications: 'BSN, RN',
      email: 'abena.boateng@stjude-health.org', phone: '+233 24 555 0110', leaveDates: []
    },
    {
      id: 'STF-NUR-02', medoraProId: 'MPRO-77109', name: 'Nurse Grace Owusu', role: 'Nurse', category: 'Nursing Staff',
      departmentId: 'DEPT-01', specialty: 'ICU & Cardiac Nursing', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 0, licenseNumber: 'NMC-GH-22891', licenseStatus: 'Verified', qualifications: 'BSN, CCRN',
      email: 'grace.owusu@stjude-health.org', phone: '+233 24 555 0111', leaveDates: []
    },
    {
      id: 'STF-PHM-01', medoraProId: 'MPRO-66201', name: 'Pharm. Daniel Kumi', role: 'Pharmacist', category: 'Pharmacy Staff',
      departmentId: 'DEPT-06', specialty: 'Clinical Pharmacy', branchId: 'st-jude', status: 'Active', availability: 'Available',
      consultationFee: 0, licenseNumber: 'PC-GH-11902', licenseStatus: 'Verified', qualifications: 'PharmD',
      email: 'daniel.kumi@stjude-health.org', phone: '+233 24 555 0120', leaveDates: []
    },
    {
      id: 'STF-LAB-01', medoraProId: 'MPRO-55104', name: 'Isaac Tetteh', role: 'Lab Technician', category: 'Laboratory Staff',
      departmentId: 'DEPT-05', specialty: 'Hematology & Chemistry', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 0, licenseNumber: 'AHPC-LAB-3302', licenseStatus: 'Verified', qualifications: 'BSc Med Lab Sci',
      email: 'isaac.tetteh@stjude-health.org', phone: '+233 24 555 0130', leaveDates: []
    },
    {
      id: 'STF-IMG-01', medoraProId: 'MPRO-44108', name: 'Dr. Nadia Al-Mansoor', role: 'Radiologist', category: 'Imaging Staff',
      departmentId: 'DEPT-07', specialty: 'Diagnostic Radiology', branchId: 'st-jude', status: 'Active', availability: 'Available',
      consultationFee: 0, licenseNumber: 'MDC-GH-49011', licenseStatus: 'Verified', qualifications: 'MD, FRCR',
      email: 'nadia.almansoor@stjude-health.org', phone: '+233 24 555 0140', leaveDates: []
    },
    {
      id: 'STF-IMG-02', medoraProId: 'MPRO-44112', name: 'Samuel Adjei', role: 'Imaging Technician', category: 'Imaging Staff',
      departmentId: 'DEPT-07', specialty: 'CT & MRI Operations', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 0, licenseNumber: 'AHPC-RAD-1182', licenseStatus: 'Verified', qualifications: 'BSc Radiography',
      email: 'samuel.adjei@stjude-health.org', phone: '+233 24 555 0141', leaveDates: []
    },
    {
      id: 'STF-ALL-01', medoraProId: 'MPRO-33101', name: 'Clara Mensah-Bonsu', role: 'Physiotherapist', category: 'Allied Health',
      departmentId: 'DEPT-02', specialty: 'Musculoskeletal Rehab', branchId: 'st-jude-west', status: 'Active', availability: 'Available',
      consultationFee: 120, licenseNumber: 'AHPC-PT-0912', licenseStatus: 'Verified', qualifications: 'DPT',
      email: 'clara.bonsu@stjude-health.org', phone: '+233 24 555 0150', leaveDates: []
    },
    {
      id: 'STF-ADM-01', medoraProId: 'MPRO-11014', name: 'Olivia Carter', role: 'Receptionist', category: 'Administrative Staff',
      departmentId: 'DEPT-08', specialty: 'Front Desk & Admissions', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 0, licenseNumber: 'N/A', licenseStatus: 'Institutional Verified', qualifications: 'BA Healthcare Admin',
      email: 'olivia.carter@stjude-health.org', phone: '+233 24 555 0160', leaveDates: []
    },
    {
      id: 'STF-ADM-02', medoraProId: 'MPRO-11018', name: 'James Miller', role: 'Billing Officer', category: 'Administrative Staff',
      departmentId: 'DEPT-08', specialty: 'Revenue & Claims', branchId: 'st-jude', status: 'Active', availability: 'On Duty',
      consultationFee: 0, licenseNumber: 'N/A', licenseStatus: 'Institutional Verified', qualifications: 'BSc Accounting',
      email: 'james.miller@stjude-health.org', phone: '+233 24 555 0161', leaveDates: []
    }
  ];

  // Professional Affiliations
  const affiliations = [
    { id: 'AFF-001', medoraProId: 'MPRO-99210', name: 'Dr. Helena Brooks', specialty: 'Endocrinology', departmentId: 'DEPT-02', branchId: 'st-jude', requestDate: yesterday, status: 'Pending Request', direction: 'Incoming Request' },
    { id: 'AFF-002', medoraProId: 'MPRO-99218', name: 'Dr. Victor Chen', specialty: 'Orthopedic Surgery', departmentId: 'DEPT-03', branchId: 'st-jude', requestDate: past2Days, status: 'Approved', direction: 'Invited by Facility' },
    { id: 'AFF-003', medoraProId: 'MPRO-88410', name: 'Dr. Marcus Vance', specialty: 'Cardiology', departmentId: 'DEPT-01', branchId: 'st-jude', requestDate: '2025-01-12', status: 'Active Affiliation', direction: 'Active Roster' },
    { id: 'AFF-004', medoraProId: 'MPRO-99240', name: 'Dr. Raymond Kofi', specialty: 'Dermatology', departmentId: 'DEPT-02', branchId: 'st-jude-west', requestDate: past4Days, status: 'Rejected', direction: 'Incoming Request' }
  ];

  // Staff Schedules
  const staffSchedules = [
    { id: 'SCH-01', staffId: 'STF-DOC-01', departmentId: 'DEPT-01', shiftType: 'Morning Clinic', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], startTime: '08:00', endTime: '14:00', date: today, status: 'Scheduled' },
    { id: 'SCH-02', staffId: 'STF-DOC-02', departmentId: 'DEPT-02', shiftType: 'OPD Consultation', days: ['Mon', 'Wed', 'Fri'], startTime: '09:00', endTime: '16:00', date: today, status: 'Scheduled' },
    { id: 'SCH-03', staffId: 'STF-DOC-03', departmentId: 'DEPT-03', shiftType: 'Emergency Day Shift', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '07:00', endTime: '19:00', date: today, status: 'On Duty' },
    { id: 'SCH-04', staffId: 'STF-NUR-01', departmentId: 'DEPT-03', shiftType: 'Triage Shift A', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], startTime: '07:00', endTime: '15:00', date: today, status: 'On Duty' },
    { id: 'SCH-05', staffId: 'STF-NUR-02', departmentId: 'DEPT-01', shiftType: 'ICU Ward Shift', days: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'], startTime: '08:00', endTime: '16:00', date: today, status: 'On Duty' },
    { id: 'SCH-06', staffId: 'STF-PHM-01', departmentId: 'DEPT-06', shiftType: 'Dispensary Shift', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], startTime: '08:00', endTime: '17:00', date: today, status: 'Scheduled' },
    { id: 'SCH-07', staffId: 'STF-LAB-01', departmentId: 'DEPT-05', shiftType: 'Lab Bench Morning', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], startTime: '07:30', endTime: '15:30', date: today, status: 'On Duty' }
  ];

  // Healthcare Teams
  const healthcareTeams = [
    { id: 'TEAM-01', name: 'Rapid Cardiac Response Team', departmentId: 'DEPT-01', memberIds: ['STF-DOC-01', 'STF-NUR-02'], status: 'Active' },
    { id: 'TEAM-02', name: 'Emergency Trauma Unit Alpha', departmentId: 'DEPT-03', memberIds: ['STF-DOC-03', 'STF-NUR-01'], status: 'Active' },
    { id: 'TEAM-03', name: 'Chronic Care Coordination Team', departmentId: 'DEPT-02', memberIds: ['STF-DOC-02', 'STF-ALL-01', 'STF-PHM-01'], status: 'Active' }
  ];

  // Roles & Permissions Matrix
  const permissionModules = [
    'Hospital Profile', 'Departments', 'Staff Management', 'Roles & Permissions',
    'Patient Administration', 'Appointments', 'OPD / IPD / Beds', 'Care Management',
    'Task Management', 'Lab & Pharmacy Ops', 'Billing & Payments', 'Communication',
    'Reports', 'Privacy & Consent', 'Exceptional Clinical Access', 'Audit Logs',
    'Emergency Workflow', 'Facility Settings'
  ];

  const roles = [
    {
      id: 'ROLE-FAC-ADMIN', name: 'Facility Administrator', isTemplate: true,
      description: 'Operational & administrative oversight of assigned hospital/branches. No unrestricted clinical editing or self-approval.',
      permissions: {
        'Hospital Profile': { view: true, create: false, edit: true, delete: false, approve: false },
        'Departments': { view: true, create: true, edit: true, delete: false, approve: false },
        'Staff Management': { view: true, create: true, edit: true, delete: false, approve: true },
        'Roles & Permissions': { view: true, create: true, edit: true, delete: false, approve: false },
        'Patient Administration': { view: true, create: true, edit: true, delete: false, approve: false },
        'Appointments': { view: true, create: true, edit: true, delete: false, approve: false },
        'OPD / IPD / Beds': { view: true, create: true, edit: true, delete: false, approve: false },
        'Care Management': { view: true, create: false, edit: false, delete: false, approve: false },
        'Task Management': { view: true, create: true, edit: true, delete: false, approve: false },
        'Lab & Pharmacy Ops': { view: true, create: false, edit: true, delete: false, approve: false },
        'Billing & Payments': { view: true, create: false, edit: false, delete: false, approve: false },
        'Communication': { view: true, create: true, edit: false, delete: false, approve: false },
        'Reports': { view: true, create: true, edit: false, delete: false, approve: false },
        'Privacy & Consent': { view: true, create: true, edit: false, delete: false, approve: false },
        'Exceptional Clinical Access': { view: true, create: true, edit: false, delete: false, approve: false },
        'Audit Logs': { view: true, create: false, edit: false, delete: false, approve: false },
        'Emergency Workflow': { view: true, create: true, edit: true, delete: false, approve: false },
        'Facility Settings': { view: true, create: true, edit: true, delete: false, approve: false }
      }
    },
    {
      id: 'ROLE-DOCTOR', name: 'Doctor', isTemplate: true,
      description: 'Clinical consultations, care plans, prescriptions, clinical discharge, and diagnostic review.',
      permissions: {
        'Patient Administration': { view: true, create: false, edit: false, delete: false, approve: false },
        'Appointments': { view: true, create: true, edit: true, delete: false, approve: false },
        'OPD / IPD / Beds': { view: true, create: false, edit: true, delete: false, approve: true },
        'Care Management': { view: true, create: true, edit: true, delete: false, approve: true },
        'Emergency Workflow': { view: true, create: true, edit: true, delete: false, approve: true }
      }
    },
    {
      id: 'ROLE-NURSE', name: 'Nurse', isTemplate: true,
      description: 'Triage, ward nursing care, bed status updates, and care team execution.',
      permissions: {
        'Patient Administration': { view: true, create: false, edit: false, delete: false, approve: false },
        'OPD / IPD / Beds': { view: true, create: false, edit: true, delete: false, approve: false },
        'Care Management': { view: true, create: false, edit: true, delete: false, approve: false },
        'Task Management': { view: true, create: false, edit: true, delete: false, approve: false }
      }
    },
    {
      id: 'ROLE-RECEPTIONIST', name: 'Receptionist', isTemplate: true,
      description: 'Front-desk intake, patient registration, appointments, queue & check-in.',
      permissions: {
        'Patient Administration': { view: true, create: true, edit: true, delete: false, approve: false },
        'Appointments': { view: true, create: true, edit: true, delete: false, approve: false },
        'OPD / IPD / Beds': { view: true, create: true, edit: true, delete: false, approve: false }
      }
    },
    {
      id: 'ROLE-BILLING', name: 'Billing Officer', isTemplate: true,
      description: 'Invoicing, payments, refunds, receipts, and insurance claims.',
      permissions: {
        'Billing & Payments': { view: true, create: true, edit: true, delete: false, approve: true },
        'Reports': { view: true, create: true, edit: false, delete: false, approve: false }
      }
    },
    {
      id: 'ROLE-LAB', name: 'Laboratory Staff', isTemplate: true,
      description: 'Specimen processing, test execution, and clinical lab result verification.',
      permissions: {
        'Lab & Pharmacy Ops': { view: true, create: true, edit: true, delete: false, approve: true }
      }
    },
    {
      id: 'ROLE-PHARMACY', name: 'Pharmacy Staff', isTemplate: true,
      description: 'Licensed prescription verification, dispensing approval, and pharmacy inventory.',
      permissions: {
        'Lab & Pharmacy Ops': { view: true, create: true, edit: true, delete: false, approve: true }
      }
    },
    {
      id: 'ROLE-IMAGING', name: 'Imaging Staff', isTemplate: true,
      description: 'Radiology scheduling, modality execution, and diagnostic imaging reporting.',
      permissions: {
        'Lab & Pharmacy Ops': { view: true, create: true, edit: true, delete: false, approve: true }
      }
    }
  ];

  // Patients (Fictional — administrative fields only; clinical payloads masked)
  const patients = [
    {
      id: 'PAT-1001', medoraHealthId: 'MHR-2026-4410', mrn: 'SJMC-001042', name: 'Kwabena Asante',
      dob: '1978-04-12', age: 48, gender: 'Male', phone: '+233 24 410 8821', noPhone: false,
      email: 'kwabena.asante@example.com', address: '14 Cantonments Rd, Accra',
      emergencyContact: 'Abena Asante (+233 24 410 8899)', insuranceStatus: 'Insured — NHIS Gold',
      tags: ['VIP', 'Chronic Care'], registrationDate: '2025-08-14', consentRestricted: false,
      isTemporaryEmergency: false, branchId: 'st-jude'
    },
    {
      id: 'PAT-1002', medoraHealthId: 'MHR-2026-4418', mrn: 'SJMC-001049', name: 'Mariam Ibrahim',
      dob: '1991-09-23', age: 35, gender: 'Female', phone: '+233 20 881 2210', noPhone: false,
      email: 'mariam.ibrahim@example.com', address: '28 East Legon Ave, Accra',
      emergencyContact: 'Yusuf Ibrahim (+233 20 881 2211)', insuranceStatus: 'Insured — Acacia Health',
      tags: ['Maternal'], registrationDate: '2025-11-02', consentRestricted: true,
      isTemporaryEmergency: false, branchId: 'st-jude'
    },
    {
      id: 'PAT-1003', medoraHealthId: 'MHR-2026-4425', mrn: 'SJMC-001055', name: 'David Boateng',
      dob: '1965-01-30', age: 61, gender: 'Male', phone: '+233 27 332 9901', noPhone: false,
      email: '', address: '9 Airport Residential Area, Accra',
      emergencyContact: 'Grace Boateng (+233 27 332 9902)', insuranceStatus: 'Self-Pay',
      tags: ['Senior'], registrationDate: '2026-01-19', consentRestricted: false,
      isTemporaryEmergency: false, branchId: 'st-jude'
    },
    {
      id: 'PAT-1004', medoraHealthId: 'MHR-2026-4431', mrn: 'SJMC-001061', name: 'Amina Mensah',
      dob: '2018-06-15', age: 8, gender: 'Female', phone: '', noPhone: true,
      email: '', address: '45 Dansoman High St, Accra',
      emergencyContact: 'Fatima Mensah (Guardian) (+233 54 112 7700)', insuranceStatus: 'Insured — NHIS Basic',
      tags: ['Pediatric', 'No-Phone'], registrationDate: '2026-02-05', consentRestricted: false,
      isTemporaryEmergency: false, branchId: 'st-jude-west'
    },
    {
      id: 'PAT-1005', medoraHealthId: 'MHR-2026-4440', mrn: 'SJMC-001070', name: 'Samuel Osei-Tutu',
      dob: '1984-11-08', age: 42, gender: 'Male', phone: '+233 24 900 4512', noPhone: false,
      email: 's.oseitutu@example.com', address: '71 Osu Oxford St, Accra',
      emergencyContact: 'Kofi Osei-Tutu (+233 24 900 4513)', insuranceStatus: 'Insured — Enterprise Life',
      tags: ['IPD Active'], registrationDate: yesterday, consentRestricted: false,
      isTemporaryEmergency: false, branchId: 'st-jude'
    },
    {
      id: 'PAT-1006', medoraHealthId: 'TEMP-EMG-9012', mrn: 'SJMC-EMG-0912', name: 'Unidentified Male (Trauma-01)',
      dob: '', age: 38, gender: 'Male', phone: '', noPhone: true,
      email: '', address: 'Brought in by Ambulance — Ridge Highway',
      emergencyContact: 'Pending Verification', insuranceStatus: 'Emergency Unverified',
      tags: ['Emergency Temporary'], registrationDate: today, consentRestricted: false,
      isTemporaryEmergency: true, branchId: 'st-jude'
    }
  ];

  // Potential Duplicate Patients
  const duplicateCandidates = [
    {
      id: 'DUP-01', primaryPatientId: 'PAT-1001',
      duplicateRecord: {
        medoraHealthId: 'MHR-2026-4410-B', mrn: 'SJMC-001198', name: 'Kwabena K. Asante',
        dob: '1978-04-12', gender: 'Male', phone: '+233 24 410 8821', address: '14 Cantonments Road, Accra'
      },
      matchingFields: ['Date of Birth', 'Phone Number', 'Gender'],
      conflictingFields: ['Middle Initial', 'MRN'],
      confidenceScore: 94,
      status: 'Pending Review'
    },
    {
      id: 'DUP-02', primaryPatientId: 'PAT-1003',
      duplicateRecord: {
        medoraHealthId: 'MHR-2026-4902', mrn: 'SJOC-000412', name: 'David K. Boateng',
        dob: '1965-01-30', gender: 'Male', phone: '+233 27 332 9900', address: 'Airport Residential, Accra'
      },
      matchingFields: ['Date of Birth', 'Gender', 'Last Name'],
      conflictingFields: ['Phone Number (last digit)', 'Branch MRN'],
      confidenceScore: 81,
      status: 'Verification Requested'
    },
    {
      id: 'DUP-03', primaryPatientId: 'PAT-1005',
      duplicateRecord: {
        medoraHealthId: 'MHR-2026-4449', mrn: 'SJMC-001204', name: 'Sam Osei-Tutu',
        dob: '1984-11-08', gender: 'Male', phone: '+233 24 900 4512', address: '71 Osu St, Accra'
      },
      matchingFields: ['Date of Birth', 'Phone Number'],
      conflictingFields: ['First Name Abbreviation'],
      confidenceScore: 88,
      status: 'Pending Review'
    }
  ];

  // Medical Records Operational Completeness
  const medicalRecordCompleteness = [
    { id: 'REC-C01', patientId: 'PAT-1001', recordStatus: 'Complete', documentAvailability: 'ID, Insurance Card, Consent Signed', requestStatus: 'No Open Requests', missingCount: 0 },
    { id: 'REC-C02', patientId: 'PAT-1002', recordStatus: 'Consent Restricted', documentAvailability: 'Masked per Patient Consent', requestStatus: 'Pending Access Review', missingCount: 0 },
    { id: 'REC-C03', patientId: 'PAT-1003', recordStatus: 'Incomplete', documentAvailability: 'Missing Signed Intake Form', requestStatus: 'Requested from Patient', missingCount: 1 },
    { id: 'REC-C04', patientId: 'PAT-1004', recordStatus: 'Incomplete', documentAvailability: 'Missing Guardian ID Copy', requestStatus: 'Pending Guardian Upload', missingCount: 1 },
    { id: 'REC-C05', patientId: 'PAT-1006', recordStatus: 'Emergency Temporary', documentAvailability: 'Temporary Trauma Record', requestStatus: 'Identity Verification Pending', missingCount: 2 }
  ];

  // Appointments
  const appointments = [
    { id: 'APT-5001', patientId: 'PAT-1001', doctorId: 'STF-DOC-01', departmentId: 'DEPT-01', type: 'Follow-up Consultation', date: today, time: '09:00', status: 'Checked In', notes: 'Routine cardiac follow-up', isWalkIn: false },
    { id: 'APT-5002', patientId: 'PAT-1002', doctorId: 'STF-DOC-02', departmentId: 'DEPT-02', type: 'OPD Consultation', date: today, time: '10:20', status: 'Scheduled', notes: 'General review', isWalkIn: false },
    { id: 'APT-5003', patientId: 'PAT-1003', doctorId: 'STF-DOC-01', departmentId: 'DEPT-01', type: 'OPD Consultation', date: today, time: '11:00', status: 'In Consultation', notes: 'BP monitoring check-in', isWalkIn: false },
    { id: 'APT-5004', patientId: 'PAT-1004', doctorId: 'STF-DOC-02', departmentId: 'DEPT-02', type: 'Walk-in Visit', date: today, time: '11:40', status: 'Waiting', notes: 'Walk-in pediatric fever triage', isWalkIn: true },
    { id: 'APT-5005', patientId: 'PAT-1005', doctorId: 'STF-DOC-01', departmentId: 'DEPT-01', type: 'Pre-Admission Eval', date: yesterday, time: '14:00', status: 'Completed', notes: 'Admitted to Ward B', isWalkIn: false }
  ];

  // OPD Visits
  const opdVisits = [
    { id: 'OPD-301', patientId: 'PAT-1001', doctorId: 'STF-DOC-01', departmentId: 'DEPT-01', visitType: 'Follow-up Visit', token: 'Q-101', checkInStatus: 'Checked In', consultationStatus: 'Waiting for Doctor', billingStatus: 'Paid', visitStatus: 'Active', date: today },
    { id: 'OPD-302', patientId: 'PAT-1003', doctorId: 'STF-DOC-01', departmentId: 'DEPT-01', visitType: 'New Visit', token: 'Q-102', checkInStatus: 'Checked In', consultationStatus: 'In Consultation', billingStatus: 'Paid', visitStatus: 'Active', date: today },
    { id: 'OPD-303', patientId: 'PAT-1004', doctorId: 'STF-DOC-02', departmentId: 'DEPT-02', visitType: 'New Visit', token: 'Q-103', checkInStatus: 'Checked In', consultationStatus: 'Queued', billingStatus: 'Pending', visitStatus: 'Active', date: today },
    { id: 'OPD-304', patientId: 'PAT-1002', doctorId: 'STF-DOC-02', departmentId: 'DEPT-02', visitType: 'Follow-up Visit', token: 'Q-104', checkInStatus: 'Not Checked In', consultationStatus: 'Scheduled', billingStatus: 'Pending', visitStatus: 'Scheduled', date: today }
  ];

  // Beds
  const beds = [
    { id: 'BED-ICU-01', ward: 'ICU', room: 'ICU-101', type: 'ICU Bed', status: 'Occupied', patientId: 'PAT-1006', admissionId: 'ADM-9002', dailyRate: 850 },
    { id: 'BED-ICU-02', ward: 'ICU', room: 'ICU-102', type: 'ICU Bed', status: 'Available', patientId: null, admissionId: null, dailyRate: 850 },
    { id: 'BED-ICU-03', ward: 'ICU', room: 'ICU-103', type: 'ICU Bed', status: 'Reserved', patientId: 'PAT-1003', admissionId: null, dailyRate: 850 },
    { id: 'BED-GEN-01', ward: 'General Ward A', room: 'GW-201', type: 'General Ward', status: 'Occupied', patientId: 'PAT-1005', admissionId: 'ADM-9001', dailyRate: 220 },
    { id: 'BED-GEN-02', ward: 'General Ward A', room: 'GW-201', type: 'General Ward', status: 'Available', patientId: null, admissionId: null, dailyRate: 220 },
    { id: 'BED-GEN-03', ward: 'General Ward A', room: 'GW-202', type: 'General Ward', status: 'Available', patientId: null, admissionId: null, dailyRate: 220 },
    { id: 'BED-GEN-04', ward: 'General Ward B', room: 'GW-204', type: 'General Ward', status: 'Maintenance', patientId: null, admissionId: null, dailyRate: 220 },
    { id: 'BED-PRV-01', ward: 'Private Wing', room: 'PRV-301', type: 'Private Room', status: 'Occupied', patientId: 'PAT-1001', admissionId: 'ADM-9003', dailyRate: 480 },
    { id: 'BED-PRV-02', ward: 'Private Wing', room: 'PRV-302', type: 'Private Room', status: 'Available', patientId: null, admissionId: null, dailyRate: 480 },
    { id: 'BED-PRV-03', ward: 'Private Wing', room: 'PRV-303', type: 'Private Room', status: 'Available', patientId: null, admissionId: null, dailyRate: 480 }
  ];

  // Admissions (IPD & Discharge Planning)
  const admissions = [
    {
      id: 'ADM-9001', patientId: 'PAT-1005', admissionDate: yesterday, doctorId: 'STF-DOC-01', departmentId: 'DEPT-01',
      ward: 'General Ward A', room: 'GW-201', bedId: 'BED-GEN-01', status: 'Active',
      clinicalDischargeStatus: 'Cleared by Doctor', adminDischargeStatus: 'Pending Clearance',
      billingStatus: 'Balance Outstanding', plannedDischargeDate: tomorrow
    },
    {
      id: 'ADM-9002', patientId: 'PAT-1006', admissionDate: today, doctorId: 'STF-DOC-03', departmentId: 'DEPT-03',
      ward: 'ICU', room: 'ICU-101', bedId: 'BED-ICU-01', status: 'Active',
      clinicalDischargeStatus: 'Not Cleared', adminDischargeStatus: 'Inpatient Active',
      billingStatus: 'Emergency Guarantee', plannedDischargeDate: next5Days
    },
    {
      id: 'ADM-9003', patientId: 'PAT-1001', admissionDate: past4Days, doctorId: 'STF-DOC-01', departmentId: 'DEPT-01',
      ward: 'Private Wing', room: 'PRV-301', bedId: 'BED-PRV-01', status: 'Active',
      clinicalDischargeStatus: 'Not Cleared', adminDischargeStatus: 'Inpatient Active',
      billingStatus: 'Insured — Covered', plannedDischargeDate: next2Days
    },
    {
      id: 'ADM-8995', patientId: 'PAT-1003', admissionDate: past7Days, doctorId: 'STF-DOC-02', departmentId: 'DEPT-02',
      ward: 'General Ward A', room: 'GW-202', bedId: 'BED-GEN-03', status: 'Discharged',
      clinicalDischargeStatus: 'Cleared by Doctor', adminDischargeStatus: 'Completed',
      billingStatus: 'Settled', plannedDischargeDate: past2Days
    }
  ];

  // Care Plans (Operational Monitoring Only)
  const carePlans = [
    { id: 'CP-401', patientId: 'PAT-1001', teamId: 'TEAM-01', status: 'Active', progress: 'On Track (75%)', pendingTasks: 1, lastUpdated: yesterday },
    { id: 'CP-402', patientId: 'PAT-1003', teamId: 'TEAM-03', status: 'Active', progress: 'Follow-up Due (50%)', pendingTasks: 2, lastUpdated: past2Days },
    { id: 'CP-403', patientId: 'PAT-1005', teamId: 'TEAM-01', status: 'Active', progress: 'Inpatient Monitoring (40%)', pendingTasks: 1, lastUpdated: today }
  ];

  // Care Programs
  const carePrograms = [
    { id: 'PRG-01', name: 'Diabetes Management', enrolled: 42, capacity: 60, teamId: 'TEAM-03', status: 'Active', utilization: '70%' },
    { id: 'PRG-02', name: 'Hypertension Management', enrolled: 58, capacity: 75, teamId: 'TEAM-01', status: 'Active', utilization: '77%' },
    { id: 'PRG-03', name: 'Maternal Care', enrolled: 29, capacity: 40, teamId: 'TEAM-03', status: 'Active', utilization: '73%' }
  ];

  // Tasks (Consent-scoped visibility)
  const tasks = [
    { id: 'TSK-101', title: 'Verify insurance pre-authorization for IPD admission', patientId: 'PAT-1005', departmentId: 'DEPT-08', assignedTo: 'STF-ADM-02', assignedBy: 'Elena Vance', dueDate: today, priority: 'High', status: 'In Progress', scopeNote: 'Insurance & billing verification only; clinical chart masked.' },
    { id: 'TSK-102', title: 'Sanitize and prepare ICU-102 for incoming transfer', patientId: null, departmentId: 'DEPT-03', assignedTo: 'STF-NUR-01', assignedBy: 'Elena Vance', dueDate: today, priority: 'Urgent', status: 'Pending', scopeNote: 'Facility bed readiness task.' },
    { id: 'TSK-103', title: 'Obtain guardian ID copy for pediatric folder', patientId: 'PAT-1004', departmentId: 'DEPT-08', assignedTo: 'STF-ADM-01', assignedBy: 'Elena Vance', dueDate: tomorrow, priority: 'Normal', status: 'Pending', scopeNote: 'Administrative document collection only.' },
    { id: 'TSK-104', title: 'Calibrate Chemistry Analyzer #2 after maintenance', patientId: null, departmentId: 'DEPT-05', assignedTo: 'STF-LAB-01', assignedBy: 'Elena Vance', dueDate: yesterday, priority: 'High', status: 'Escalated', scopeNote: 'Equipment operational readiness.' },
    { id: 'TSK-105', title: 'Confirm ambulance referral paperwork for Trauma-01', patientId: 'PAT-1006', departmentId: 'DEPT-03', assignedTo: 'STF-ADM-01', assignedBy: 'Dr. Kwame Mensah', dueDate: today, priority: 'Urgent', status: 'Completed', scopeNote: 'Identity & referral packet coordination.' }
  ];

  // Laboratory Operational Orders (No clinical result values)
  const labOrders = [
    { id: 'LAB-701', patientId: 'PAT-1001', testCategory: 'Cardiac Biomarker Panel', priority: 'Routine', assignedTechId: 'STF-LAB-01', tatTarget: '2h', elapsed: '1h 15m', status: 'In Progress', equipment: 'Analyzer-A1 (Online)' },
    { id: 'LAB-702', patientId: 'PAT-1005', testCategory: 'Complete Metabolic Profile', priority: 'Urgent', assignedTechId: 'STF-LAB-01', tatTarget: '1h', elapsed: '1h 25m', status: 'Delayed', equipment: 'Analyzer-B2 (Calibration)' },
    { id: 'LAB-703', patientId: 'PAT-1003', testCategory: 'Lipid & Glucose Screen', priority: 'Routine', assignedTechId: 'STF-LAB-01', tatTarget: '3h', elapsed: '0h 40m', status: 'Pending', equipment: 'Analyzer-A1 (Online)' },
    { id: 'LAB-704', patientId: 'PAT-1006', testCategory: 'Trauma Stat Panel', priority: 'STAT', assignedTechId: 'STF-LAB-01', tatTarget: '30m', elapsed: '22m', status: 'Completed', equipment: 'Stat-Unit-1 (Online)' }
  ];

  // Imaging Operational Metadata (No clinical imaging results)
  const imagingOrders = [
    { id: 'IMG-601', patientId: 'PAT-1006', modality: 'CT Trauma Scan', priority: 'STAT', assignedStaffId: 'STF-IMG-02', status: 'In Progress', scheduledTime: `${today} 10:30` },
    { id: 'IMG-602', patientId: 'PAT-1001', modality: 'Chest X-Ray (2 Views)', priority: 'Routine', assignedStaffId: 'STF-IMG-02', status: 'Pending', scheduledTime: `${today} 13:00` },
    { id: 'IMG-603', patientId: 'PAT-1005', modality: 'Echocardiogram', priority: 'Urgent', assignedStaffId: 'STF-IMG-01', status: 'Completed', scheduledTime: `${yesterday} 15:15` }
  ];

  // Pharmacy Operational Orders & Inventory (No dispensing approval by admin)
  const pharmacyOrders = [
    { id: 'PHM-801', prescriptionRef: 'RX-2026-991', patientId: 'PAT-1001', departmentId: 'DEPT-01', status: 'Pending Dispensing', createdDate: today },
    { id: 'PHM-802', prescriptionRef: 'RX-2026-992', patientId: 'PAT-1005', departmentId: 'DEPT-01', status: 'Completed Dispensing', createdDate: today },
    { id: 'PHM-803', prescriptionRef: 'RX-2026-993', patientId: 'PAT-1003', departmentId: 'DEPT-02', status: 'Pending Dispensing', createdDate: today }
  ];

  const pharmacyInventory = [
    { id: 'INV-01', category: 'Cardiovascular Agents', itemName: 'Atorvastatin 20mg (Pack)', stockLevel: 14, reorderThreshold: 25, status: 'Low Stock' },
    { id: 'INV-02', category: 'Antibiotics', itemName: 'Amoxicillin-Clavulanate 625mg', stockLevel: 88, reorderThreshold: 30, status: 'Adequate' },
    { id: 'INV-03', category: 'Emergency Resuscitation', itemName: 'Epinephrine 1mg/mL Ampoules', stockLevel: 8, reorderThreshold: 20, status: 'Low Stock' },
    { id: 'INV-04', category: 'Analgesics', itemName: 'Paracetamol IV 1000mg', stockLevel: 120, reorderThreshold: 40, status: 'Adequate' }
  ];

  // Prescription Oversight Metadata ONLY
  const prescriptions = [
    { refId: 'RX-2026-991', patientId: 'PAT-1001', departmentId: 'DEPT-01', createdDate: today, workflowStatus: 'Pending Pharmacist Verification', dispensingStatus: 'Awaiting Dispense' },
    { refId: 'RX-2026-992', patientId: 'PAT-1005', departmentId: 'DEPT-01', createdDate: today, workflowStatus: 'Pharmacist Verified', dispensingStatus: 'Dispensed' },
    { refId: 'RX-2026-993', patientId: 'PAT-1003', departmentId: 'DEPT-02', createdDate: today, workflowStatus: 'Pending Pharmacist Verification', dispensingStatus: 'Queued' },
    { refId: 'RX-2026-988', patientId: 'PAT-1004', departmentId: 'DEPT-04', createdDate: yesterday, workflowStatus: 'Pharmacist Verified', dispensingStatus: 'Dispensed' }
  ];

  // Referrals (Always has PDF referral letter available)
  const referrals = [
    { id: 'REF-301', patientId: 'PAT-1001', fromDeptId: 'DEPT-02', toDeptOrFacility: 'Cardiology (Internal)', date: yesterday, tatHours: 4, status: 'Assigned', pdfAvailable: true, pdfFileName: 'REF-301-Referral-Letter.pdf' },
    { id: 'REF-302', patientId: 'PAT-1006', fromDeptId: 'DEPT-03', toDeptOrFacility: 'National Neuro-Trauma Center (External)', date: today, tatHours: 1, status: 'Urgent Coordination', pdfAvailable: true, pdfFileName: 'REF-302-Emergency-Referral.pdf' },
    { id: 'REF-303', patientId: 'PAT-1003', fromDeptId: 'DEPT-02', toDeptOrFacility: 'Radiology & Imaging', date: today, tatHours: 2, status: 'Pending Assignment', pdfAvailable: true, pdfFileName: 'REF-303-Referral-Letter.pdf' }
  ];

  // Billing & Payments (Consistent totals; failed payments NOT counted as collected)
  const invoices = [
    { id: 'INV-2026-101', patientId: 'PAT-1001', departmentId: 'DEPT-01', category: 'Consultation Billing', date: today, totalAmount: 250, paidAmount: 250, status: 'Paid', finalized: true },
    { id: 'INV-2026-102', patientId: 'PAT-1005', departmentId: 'DEPT-01', category: 'Admission Billing', date: yesterday, totalAmount: 1450, paidAmount: 500, status: 'Partial', finalized: true },
    { id: 'INV-2026-103', patientId: 'PAT-1003', departmentId: 'DEPT-05', category: 'Laboratory Billing', date: today, totalAmount: 320, paidAmount: 0, status: 'Outstanding', finalized: true },
    { id: 'INV-2026-104', patientId: 'PAT-1006', departmentId: 'DEPT-07', category: 'Imaging Billing', date: today, totalAmount: 680, paidAmount: 0, status: 'Outstanding', finalized: false },
    { id: 'INV-2026-105', patientId: 'PAT-1004', departmentId: 'DEPT-06', category: 'Pharmacy Billing', date: yesterday, totalAmount: 140, paidAmount: 140, status: 'Paid', finalized: true }
  ];

  const payments = [
    { ref: 'PAY-901', invoiceId: 'INV-2026-101', patientId: 'PAT-1001', method: 'Card', amount: 250, date: today, status: 'Successful' },
    { ref: 'PAY-902', invoiceId: 'INV-2026-102', patientId: 'PAT-1005', method: 'Mobile Money', amount: 500, date: yesterday, status: 'Partial Payment' },
    { ref: 'PAY-903', invoiceId: 'INV-2026-105', patientId: 'PAT-1004', method: 'Cash', amount: 140, date: yesterday, status: 'Successful' },
    { ref: 'PAY-904', invoiceId: 'INV-2026-103', patientId: 'PAT-1003', method: 'Mobile Money', amount: 320, date: today, status: 'Failed' }
  ];

  const discountsAndTax = [
    { id: 'DSC-01', invoiceId: 'INV-2026-105', type: 'Pediatric Waiver (10%)', discountAmount: 15.50, taxAmount: 7.00, approvedBy: 'James Miller (Billing Officer)', date: yesterday },
    { id: 'DSC-02', invoiceId: 'INV-2026-101', type: 'Standard Facility Tax (5%)', discountAmount: 0, taxAmount: 12.50, approvedBy: 'System Rule', date: today }
  ];

  const refunds = [
    { id: 'RFD-01', invoiceId: 'INV-2026-098', patientId: 'PAT-1003', amount: 90, reason: 'Duplicate Lab Charge', status: 'Pending Billing Officer Approval', date: yesterday },
    { id: 'RFD-02', invoiceId: 'INV-2026-091', patientId: 'PAT-1001', amount: 50, reason: 'Cancelled Follow-up', status: 'Completed', date: past4Days }
  ];

  const receipts = [
    { id: 'RCP-7701', paymentRef: 'PAY-901', invoiceId: 'INV-2026-101', patientId: 'PAT-1001', amount: 250, date: today },
    { id: 'RCP-7702', paymentRef: 'PAY-902', invoiceId: 'INV-2026-102', patientId: 'PAT-1005', amount: 500, date: yesterday },
    { id: 'RCP-7703', paymentRef: 'PAY-903', invoiceId: 'INV-2026-105', patientId: 'PAT-1004', amount: 140, date: yesterday }
  ];

  // Communication (Simulated)
  const conversations = [
    {
      id: 'CONV-01', staffId: 'STF-ADM-01', departmentId: 'DEPT-08', unread: 1,
      messages: [
        { sender: 'Olivia Carter', time: `${today} 09:15`, text: 'Good morning Elena, Trauma-01 temporary ID SJMC-EMG-0912 has been registered at the Emergency desk.' },
        { sender: 'Elena Vance', time: `${today} 09:18`, text: 'Thank you Olivia. Please coordinate with Emergency Nursing once next-of-kin arrives.' }
      ]
    },
    {
      id: 'CONV-02', staffId: 'STF-LAB-01', departmentId: 'DEPT-05', unread: 0,
      messages: [
        { sender: 'Isaac Tetteh', time: `${today} 08:40`, text: 'Analyzer-B2 calibration is scheduled for 30 minutes; urgent samples routed to Analyzer-A1.' }
      ]
    },
    {
      id: 'CONV-03', staffId: 'STF-PHM-01', departmentId: 'DEPT-06', unread: 1,
      messages: [
        { sender: 'Pharm. Daniel Kumi', time: `${today} 10:05`, text: 'Epinephrine ampoules stock dropped below reorder threshold (8 units left).' }
      ]
    }
  ];

  const announcements = [
    { id: 'ANN-01', title: 'Annual Facility Safety Audit Day', audience: 'All Staff', priority: 'Normal', date: today, author: 'Elena Vance', message: 'Half-day outpatient scheduling applies on the upcoming Facility Safety Audit Day. Emergency & ICU operate normally.' },
    { id: 'ANN-02', title: 'ICU Bed Allocation Protocol Reminder', audience: 'Emergency & Trauma', priority: 'High', date: yesterday, author: 'Elena Vance', message: 'All ICU bed reservations must be logged in Bed Management before patient transfer.' }
  ];

  // Notifications (All 10 required categories)
  const notifications = [
    { id: 'NTF-01', category: 'Emergency Alerts', title: 'CRITICAL: Unresolved Trauma-01 Escalation', description: 'Emergency case EMG-2026-01 (Trauma-01) requires response team coordination in Emergency & Trauma.', priority: 'Critical', date: today, time: '10:32', read: false, targetRoute: 'emergency', cannotDismissUntilResolved: true },
    { id: 'NTF-02', category: 'Pharmacy Alerts', title: 'Low Stock Alert: Epinephrine 1mg/mL', description: 'Inventory dropped to 8 ampoules (below threshold of 20).', priority: 'High', date: today, time: '10:06', read: false, targetRoute: 'department-ops/pharmacy' },
    { id: 'NTF-03', category: 'Lab Ready', title: 'Lab Order LAB-704 Processing Complete', description: 'Operational status updated to Completed (clinical values restricted).', priority: 'Normal', date: today, time: '09:50', read: false, targetRoute: 'department-ops/laboratory' },
    { id: 'NTF-04', category: 'Imaging Ready', title: 'Imaging Order IMG-603 Completed', description: 'Echocardiogram operational workflow completed (results restricted).', priority: 'Normal', date: today, time: '09:42', read: true, targetRoute: 'department-ops/imaging' },
    { id: 'NTF-05', category: 'Admission Alerts', title: 'Discharge Clearance Pending: ADM-9001', description: 'Patient PAT-1005 cleared clinically; awaiting administrative & billing settlement.', priority: 'High', date: today, time: '09:20', read: false, targetRoute: 'opd-ipd-beds/discharge' },
    { id: 'NTF-06', category: 'Billing Alerts', title: 'Failed Mobile Money Payment (PAY-904)', description: 'Payment attempt for INV-2026-103 (GHS 320.00) failed.', priority: 'Normal', date: today, time: '09:10', read: true, targetRoute: 'billing-payments/payments' },
    { id: 'NTF-07', category: 'Escalation Notifications', title: 'Task TSK-104 Escalated', description: 'Chemistry Analyzer #2 calibration overdue.', priority: 'High', date: today, time: '08:55', read: false, targetRoute: 'task-management' },
    { id: 'NTF-08', category: 'Appointment Alerts', title: 'Doctor Leave Conflict Check', description: 'Dr. Sofia Patel is on approved leave today; no new slots available.', priority: 'Normal', date: today, time: '08:15', read: true, targetRoute: 'staff-management/doctors' },
    { id: 'NTF-09', category: 'RPM Alerts', title: 'RPM Device Sync Notice (Operational)', description: '2 remote monitoring kits awaiting return at Reception.', priority: 'Low', date: yesterday, time: '17:30', read: true, targetRoute: 'care-management' },
    { id: 'NTF-10', category: 'Care Program Alerts', title: 'Hypertension Program Capacity at 77%', description: '58 of 75 slots occupied in Hypertension Management.', priority: 'Normal', date: yesterday, time: '16:00', read: true, targetRoute: 'care-management/programs' }
  ];

  // Emergency Workflow Queue
  const emergencyQueue = [
    {
      id: 'EMG-2026-01', patientId: 'PAT-1006', departmentId: 'DEPT-03', priority: 'Critical (Level 1)',
      assignedTeamId: 'TEAM-02', arrivalTime: `${today} 10:12`, escalationStatus: 'Escalated to Trauma Lead',
      responseStatus: 'Active Response', acknowledged: false, isCritical: true,
      referralStatus: 'External Trauma Referral Coordinating'
    },
    {
      id: 'EMG-2026-02', patientId: 'PAT-1001', departmentId: 'DEPT-01', priority: 'High (Level 2)',
      assignedTeamId: 'TEAM-01', arrivalTime: `${today} 09:40`, escalationStatus: 'Standard Escalation',
      responseStatus: 'Stabilized / Monitoring', acknowledged: true, isCritical: false,
      referralStatus: 'Internal Cardiology'
    },
    {
      id: 'EMG-2026-03', patientId: 'PAT-1004', departmentId: 'DEPT-03', priority: 'Moderate (Level 3)',
      assignedTeamId: 'TEAM-02', arrivalTime: `${today} 11:05`, escalationStatus: 'None',
      responseStatus: 'Triage In Progress', acknowledged: true, isCritical: false,
      referralStatus: 'None'
    }
  ];

  // Consent Management & Requests
  const consentRecords = [
    { id: 'CNS-01', patientId: 'PAT-1001', authorizedScope: 'General Treatment & Billing', restrictedCategories: 'None', status: 'Active Consent', updatedDate: '2025-08-14' },
    { id: 'CNS-02', patientId: 'PAT-1002', authorizedScope: 'Demographics & Scheduling Only', restrictedCategories: 'Clinical Notes, Lab Results, Imaging, Prescriptions', status: 'Restricted', updatedDate: '2025-11-02' },
    { id: 'CNS-03', patientId: 'PAT-1003', authorizedScope: 'General Treatment', restrictedCategories: 'External Sharing', status: 'Active Consent', updatedDate: '2026-01-19' },
    { id: 'CNS-04', patientId: 'PAT-1005', authorizedScope: 'Inpatient Care & Insurance Billing', restrictedCategories: 'None', status: 'Active Consent', updatedDate: yesterday }
  ];

  const consentRequests = [
    { id: 'CRQ-201', patientId: 'PAT-1002', requestType: 'Administrative Billing Audit', categories: 'Insurance & Billing Summary', reason: 'Verify claim coding for Acacia Health.', requestedBy: 'Elena Vance', date: yesterday, status: 'Pending' },
    { id: 'CRQ-202', patientId: 'PAT-1003', requestType: 'External Referral Coordination', categories: 'Demographics & Referral Letter', reason: 'Coordinate external imaging.', requestedBy: 'Elena Vance', date: past2Days, status: 'Approved' },
    { id: 'CRQ-203', patientId: 'PAT-1002', requestType: 'Clinical History Review', categories: 'Clinical Notes', reason: 'General operational review.', requestedBy: 'Elena Vance', date: past4Days, status: 'Rejected' }
  ];

  // Exceptional Clinical Access (Critical Restricted Module)
  const exceptionalAccessRequests = [
    {
      id: 'ECA-501', patientId: 'PAT-1001', reasonCode: 'REG-AUDIT-01 (Regulatory Compliance Audit)',
      scope: 'Admission Summary Metadata (Read-Only)', justification: 'Mandatory quarterly regulatory file completeness verification.',
      requestedBy: 'Elena Vance', requestedDate: `${today} 09:00`,
      medicalDirectorApproval: 'Approved (Dr. Marcus Vance — Medical Director)',
      complianceApproval: 'Approved (Compliance Officer)',
      approvalStatus: 'Approved', approvedDurationMins: 30,
      grantedAtMs: Date.now() - (5 * 60 * 1000), // 25 mins remaining
      expiresAtMs: Date.now() + (25 * 60 * 1000),
      accessStatus: 'Active Temporary Access',
      demoProtectedSummary: 'Scoped Demonstration Metadata: Admission ADM-9003 verified complete (signed intake & discharge plan present). Full clinical notes remain outside scope.'
    },
    {
      id: 'ECA-502', patientId: 'PAT-1005', reasonCode: 'BILL-DISPUTE-02 (Billing Dispute Verification)',
      scope: 'Procedure Coding Verification', justification: 'Verify ward transfer timestamp for disputed invoice INV-2026-102.',
      requestedBy: 'Elena Vance', requestedDate: `${today} 10:15`,
      medicalDirectorApproval: 'Pending', complianceApproval: 'Pending',
      approvalStatus: 'Pending', approvedDurationMins: 0,
      grantedAtMs: null, expiresAtMs: null,
      accessStatus: 'Pending Approval',
      demoProtectedSummary: ''
    },
    {
      id: 'ECA-503', patientId: 'PAT-1003', reasonCode: 'LEGAL-REQ-03 (Authorized Legal Inquiry)',
      scope: 'Visit Timestamp Verification', justification: 'Confirm outpatient attendance dates.',
      requestedBy: 'Elena Vance', requestedDate: `${past2Days} 11:00`,
      medicalDirectorApproval: 'Approved', complianceApproval: 'Approved',
      approvalStatus: 'Approved', approvedDurationMins: 15,
      grantedAtMs: Date.now() - (48 * 3600 * 1000),
      expiresAtMs: Date.now() - (47 * 3600 * 1000),
      accessStatus: 'Expired',
      demoProtectedSummary: ''
    }
  ];

  // Audit Logs (Append-only, Metadata-only)
  const auditLogs = [
    { id: 'AUD-9001', timestamp: `${today} 10:32:10`, eventType: 'Emergency Event', actor: 'System / Emergency Desk', context: 'St. Jude Medical Center', department: 'Emergency & Trauma', outcome: 'Logged', detail: 'Critical emergency EMG-2026-01 registered for PAT-1006.' },
    { id: 'AUD-9002', timestamp: `${today} 09:05:00`, eventType: 'Login History', actor: 'Elena Vance (ADM-2026-004)', context: 'St. Jude Medical Center', department: 'Administration', outcome: 'Success', detail: 'Facility Administrator authenticated via MFA.' },
    { id: 'AUD-9003', timestamp: `${today} 09:02:14`, eventType: 'Exceptional Access', actor: 'Dr. Marcus Vance (Medical Director)', context: 'St. Jude Medical Center', department: 'Privacy & Compliance', outcome: 'Approved', detail: 'Approved ECA-501 for 30m read-only scoped verification.' },
    { id: 'AUD-9004', timestamp: `${yesterday} 16:40:22`, eventType: 'Billing Event', actor: 'James Miller (BILL-2026-018)', context: 'St. Jude Medical Center', department: 'Billing & Finance', outcome: 'Success', detail: 'Recorded partial payment PAY-902 on INV-2026-102.' },
    { id: 'AUD-9005', timestamp: `${yesterday} 14:12:05`, eventType: 'Consent Event', actor: 'Elena Vance (ADM-2026-004)', context: 'St. Jude Medical Center', department: 'Privacy & Compliance', outcome: 'Pending', detail: 'Submitted consent request CRQ-201 for PAT-1002.' }
  ];

  // Facility Service Pricing (Matches MEDORA Billing Portal)
  const servicePricing = [
    { code: 'SVC-REG-01', name: 'New Patient Registration & Folder', category: 'Patient Registration', department: 'Reception & Admitting', branchId: 'st-jude', price: 50.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-CON-OPD', name: 'Outpatient Specialist Consultation', category: 'OPD Consultation', department: 'General Medicine', branchId: 'st-jude', price: 180.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-CON-FU', name: 'Outpatient Follow-up Visit (within 14 days)', category: 'Follow-up Consultation', department: 'General Medicine', branchId: 'st-jude', price: 100.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-CON-EMG', name: 'Emergency Triage & Consultation', category: 'Emergency Consultation', department: 'Emergency & Trauma', branchId: 'st-jude', price: 220.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-ADM-FEE', name: 'Inpatient Admission Processing Fee', category: 'Admission Charges', department: 'Reception & Admitting', branchId: 'st-jude', price: 150.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-BED-GEN', name: 'General Ward Daily Bed Charge', category: 'General Ward Charges', department: 'IPD / Wards', branchId: 'st-jude', price: 220.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-BED-PRV', name: 'Private Room Daily Charge', category: 'Private Room Charges', department: 'IPD / Wards', branchId: 'st-jude', price: 480.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-BED-ICU', name: 'ICU Daily Bed & Telemetry Charge', category: 'ICU Bed Charges', department: 'ICU', branchId: 'st-jude', price: 850.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-LAB-CMP', name: 'Complete Metabolic Profile', category: 'Laboratory Services', department: 'Laboratory Services', branchId: 'st-jude', price: 320.00, currency: 'GHS', status: 'Active' },
    { code: 'SVC-IMG-CT', name: 'CT Trauma Scan (Operational)', category: 'Imaging Services', department: 'Radiology & Imaging', branchId: 'st-jude', price: 680.00, currency: 'GHS', status: 'Active' }
  ];

  // Master Data Categories
  const masterData = {
    'Specialties': [
      { id: 'MST-SP-01', code: 'CARD', name: 'Cardiology', scope: 'Facility', status: 'Active' },
      { id: 'MST-SP-02', code: 'IMED', name: 'Internal Medicine', scope: 'Facility', status: 'Active' },
      { id: 'MST-SP-03', code: 'EMED', name: 'Emergency Medicine', scope: 'Facility', status: 'Active' },
      { id: 'MST-SP-04', code: 'PEDS', name: 'Pediatrics', scope: 'Facility', status: 'Active' }
    ],
    'Consultation Types': [
      { id: 'MST-CT-01', code: 'OPD-NEW', name: 'OPD Consultation', scope: 'Facility', status: 'Active' },
      { id: 'MST-CT-02', code: 'OPD-FU', name: 'Follow-up Consultation', scope: 'Facility', status: 'Active' },
      { id: 'MST-CT-03', code: 'EMG-CON', name: 'Emergency Consultation', scope: 'Platform', status: 'Active' }
    ],
    'Appointment Types': [
      { id: 'MST-AT-01', code: 'SCH', name: 'Scheduled Clinic Visit', scope: 'Facility', status: 'Active' },
      { id: 'MST-AT-02', code: 'WLK', name: 'Walk-in Visit', scope: 'Facility', status: 'Active' },
      { id: 'MST-AT-03', code: 'PRE-ADM', name: 'Pre-Admission Eval', scope: 'Facility', status: 'Active' }
    ],
    'Payment Methods': [
      { id: 'MST-PM-01', code: 'CASH', name: 'Cash', scope: 'Facility', status: 'Active' },
      { id: 'MST-PM-02', code: 'CARD', name: 'Card', scope: 'Facility', status: 'Active' },
      { id: 'MST-PM-03', code: 'MOMO', name: 'Mobile Money', scope: 'Facility', status: 'Active' },
      { id: 'MST-PM-04', code: 'INS', name: 'Insurance', scope: 'Platform', status: 'Active' }
    ],
    'Insurance Providers': [
      { id: 'MST-IP-01', code: 'NHIS', name: 'NHIS Gold / Basic', scope: 'Platform', status: 'Active' },
      { id: 'MST-IP-02', code: 'ACACIA', name: 'Acacia Health Insurance', scope: 'Facility', status: 'Active' },
      { id: 'MST-IP-03', code: 'ENTP', name: 'Enterprise Life Health', scope: 'Facility', status: 'Active' }
    ],
    'Laboratory Test Master': [
      { id: 'MST-LB-01', code: 'LAB-CMP', name: 'Complete Metabolic Profile', scope: 'Facility', status: 'Active' },
      { id: 'MST-LB-02', code: 'LAB-CBC', name: 'Complete Blood Count', scope: 'Platform', status: 'Active' },
      { id: 'MST-LB-03', code: 'LAB-CBP', name: 'Cardiac Biomarker Panel', scope: 'Facility', status: 'Active' }
    ],
    'Imaging Test Master': [
      { id: 'MST-IM-01', code: 'IMG-XR', name: 'Chest X-Ray (2 Views)', scope: 'Platform', status: 'Active' },
      { id: 'MST-IM-02', code: 'IMG-CT', name: 'CT Trauma Scan', scope: 'Facility', status: 'Active' },
      { id: 'MST-IM-03', code: 'IMG-ECHO', name: 'Echocardiogram', scope: 'Facility', status: 'Active' }
    ],
    'Medicine Categories': [
      { id: 'MST-MC-01', code: 'MED-CV', name: 'Cardiovascular Agents', scope: 'Platform', status: 'Active' },
      { id: 'MST-MC-02', code: 'MED-AB', name: 'Antibiotics', scope: 'Platform', status: 'Active' },
      { id: 'MST-MC-03', code: 'MED-EM', name: 'Emergency Resuscitation', scope: 'Platform', status: 'Active' }
    ]
  };

  // Institutional Documents
  const documents = [
    { id: 'DOC-FAC-01', name: 'St. Jude Medical Center Operating License 2026-2027.pdf', category: 'Licenses & Registration', uploadedBy: 'Elena Vance', uploadDate: '2026-01-10', fileType: 'PDF', status: 'Verified', description: 'Ministry of Health annual facility operating license.' },
    { id: 'DOC-FAC-02', name: 'Emergency Triage & Escalation SOP v3.2.pdf', category: 'Clinical Governance SOP', uploadedBy: 'Dr. Kwame Mensah', uploadDate: '2026-02-14', fileType: 'PDF', status: 'Active', description: 'Standard operating procedure for Level 1-3 emergency escalations.' },
    { id: 'DOC-FAC-03', name: 'Privacy & Exceptional Access Policy.pdf', category: 'Compliance & Privacy', uploadedBy: 'Elena Vance', uploadDate: '2026-03-01', fileType: 'PDF', status: 'Active', description: 'Dual-approval policy for temporary clinical metadata access.' }
  ];

  // Report History
  const reportHistory = [
    { id: 'RPT-201', name: 'Monthly Operational & OPD/IPD Summary', type: 'Operational Reports', generatedBy: 'Elena Vance', date: yesterday, status: 'Completed', distribution: 'Internal Leadership' },
    { id: 'RPT-202', name: 'Daily Revenue & Collections Summary', type: 'Financial Reports', generatedBy: 'Elena Vance', date: today, status: 'Completed', distribution: 'Finance Oversight' },
    { id: 'RPT-203', name: 'Sample Facility Compliance Readiness Overview', type: 'Regulatory Reports', generatedBy: 'Elena Vance', date: past4Days, status: 'Completed', distribution: 'Compliance Archive' }
  ];

  return {
    dates: { today, yesterday, tomorrow, next2Days, next5Days, past2Days, past4Days, past7Days },
    adminProfile,
    hospitalProfile,
    branches,
    holidays,
    departments,
    staff,
    affiliations,
    staffSchedules,
    healthcareTeams,
    permissionModules,
    roles,
    patients,
    duplicateCandidates,
    medicalRecordCompleteness,
    appointments,
    opdVisits,
    beds,
    admissions,
    carePlans,
    carePrograms,
    tasks,
    labOrders,
    imagingOrders,
    pharmacyOrders,
    pharmacyInventory,
    prescriptions,
    referrals,
    invoices,
    payments,
    discountsAndTax,
    refunds,
    receipts,
    conversations,
    announcements,
    notifications,
    emergencyQueue,
    consentRecords,
    consentRequests,
    exceptionalAccessRequests,
    auditLogs,
    servicePricing,
    masterData,
    documents,
    reportHistory
  };
})();
