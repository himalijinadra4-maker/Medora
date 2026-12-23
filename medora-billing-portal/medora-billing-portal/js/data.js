/**
 * MEDORA BILLING PORTAL — CENTRALIZED SYNTHETIC DATASET
 * Aligned with MEDORA Doctor, Reception & Imaging Portals (St. Jude Medical Center).
 * All records, identifiers, and financial figures are synthetic for demonstration.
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
  const past2Days = getRelDate(-2);
  const past4Days = getRelDate(-4);
  const past7Days = getRelDate(-7);
  const next7Days = getRelDate(7);
  const next14Days = getRelDate(14);

  const staffProfile = {
    name: 'James Miller',
    designation: 'Billing Officer',
    role: 'Senior Billing Officer',
    staffId: 'BILL-2026-018',
    department: 'Billing & Finance',
    assignedCenter: 'St. Jude Medical Center',
    facilityId: 'st-jude',
    workingHours: '08:00 AM – 05:00 PM',
    email: 'james.miller@stjude-health.org',
    phone: '+233 24 555 0144',
    avatar: '',
    status: 'Verified & Active',
    permissions: {
      canGenerateInvoice: true,
      canEditDraftInvoice: true,
      canCancelInvoice: false,
      canRecordPayment: true,
      canProcessRefund: false,
      canApproveFinancials: false,
      canManageUsers: false,
      canEditBillingConfig: false,
      canEditServicePricing: false, // Read-only for ordinary billing staff; Admin-only in production
      canViewGroupReports: true
    }
  };

  const facilities = [
    {
      id: 'st-jude',
      name: 'St. Jude Medical Center',
      branch: 'Ridge Main Campus',
      entityCode: 'ENT-SJMC-01',
      groupName: 'St. Jude Healthcare Group',
      department: 'BILLING & FINANCE',
      address: '742 Healthcare Blvd / Ridge Campus',
      phone: '+233 30 255 0190',
      enabledPaymentMethods: ['Cash', 'Credit Card', 'Debit Card', 'Mobile Money', 'Bank Transfer', 'Insurance Payment']
    },
    {
      id: 'st-jude-west',
      name: 'St. Jude Outpatient Clinic (West)',
      branch: 'Airport West Annex',
      entityCode: 'ENT-SJOC-02',
      groupName: 'St. Jude Healthcare Group',
      department: 'OUTPATIENT BILLING',
      address: '18 Liberation Rd, Airport West',
      phone: '+233 30 255 0240',
      enabledPaymentMethods: ['Cash', 'Mobile Money', 'Credit Card', 'Debit Card']
    },
    {
      id: 'metro-gen',
      name: 'Metro General Hospital',
      branch: 'Metro Main',
      entityCode: 'ENT-MGH-01',
      groupName: 'Partner Network',
      department: 'FINANCE',
      address: '1050 West Medical Pkwy, Chicago, IL 60612',
      phone: '+1 (312) 555-8100',
      enabledPaymentMethods: ['Cash', 'Credit Card', 'Bank Transfer', 'Insurance Payment']
    }
  ];

  // Facility-Specific Service Pricing (Read-only for ordinary billing staff)
  const facilityServicePricing = {
    'st-jude': [
      { code: 'SVC-REG-01', category: 'Registration Fee', description: 'New Patient Registration & Folder', department: 'Reception', price: 50.00 },
      { code: 'SVC-CON-OPD', category: 'Consultation Fee', description: 'Outpatient Specialist Consultation', department: 'General Medicine', price: 180.00 },
      { code: 'SVC-CON-FU', category: 'Follow-up Consultation', description: 'Outpatient Follow-up Visit (within 14 days)', department: 'General Medicine', price: 100.00 },
      { code: 'SVC-CON-ER', category: 'Emergency Consultation', description: 'Emergency Department Triage & Stabilization', department: 'Emergency', price: 250.00 },
      { code: 'SVC-ADM-01', category: 'Admission Charges', description: 'Inpatient Admission & File Setup', department: 'IPD', price: 150.00 },
      { code: 'SVC-BED-GEN', category: 'Bed Charges', description: 'General Ward Bed (Per Day)', department: 'IPD', price: 220.00 },
      { code: 'SVC-BED-PRIV', category: 'Bed Charges', description: 'Private Room Bed (Per Day)', department: 'IPD', price: 420.00 },
      { code: 'SVC-ICU-01', category: 'ICU Charges', description: 'Intensive Care Unit Bed & Monitoring (Per Day)', department: 'ICU', price: 950.00 },
      { code: 'SVC-NRS-01', category: 'Nursing Charges', description: 'Billable Inpatient Nursing Care (Per Day)', department: 'Nursing', price: 85.00 },
      { code: 'SVC-LAB-CBC', category: 'Laboratory Charges', description: 'Complete Blood Count (CBC) & Differential', department: 'Laboratory', price: 95.00 },
      { code: 'SVC-LAB-CMP', category: 'Laboratory Charges', description: 'Comprehensive Metabolic Panel (CMP)', department: 'Laboratory', price: 160.00 },
      { code: 'SVC-IMG-CXR', category: 'Imaging Charges', description: 'Chest X-Ray (PA & Lateral)', department: 'Imaging', price: 220.00 },
      { code: 'SVC-IMG-CTPA', category: 'Imaging Charges', description: 'CT Pulmonary Angiography (Chest)', department: 'Imaging', price: 1450.00 },
      { code: 'SVC-IMG-US', category: 'Imaging Charges', description: 'Neck & Parathyroid Ultrasound', department: 'Imaging', price: 340.00 },
      { code: 'SVC-PROC-01', category: 'Procedure Charges', description: 'IV Cannulation & Infusions Setup', department: 'Procedures', price: 110.00 },
      { code: 'SVC-SURG-01', category: 'Surgery Charges', description: 'Minor Orthopedic / Debridement Procedure', department: 'Surgery', price: 1850.00 },
      { code: 'SVC-PHM-01', category: 'Pharmacy Charges', description: 'Inpatient / Outpatient Dispensed Medication', department: 'Pharmacy', price: 145.00 },
      { code: 'SVC-SUP-01', category: 'Medical Supplies', description: 'Sterile Dressing & Consumables Pack', department: 'Nursing', price: 65.00 },
      { code: 'SVC-VAC-01', category: 'Vaccination Charges', description: 'Adult Tetanus / Influenza Immunization', department: 'OPD', price: 120.00 },
      { code: 'SVC-MISC-01', category: 'Service Charges', description: 'Medical Report / Administrative Processing', department: 'Billing', price: 40.00 },
      { code: 'SVC-MISC-02', category: 'Miscellaneous Charges', description: 'Ambulance Transfer / Escort Fee', department: 'Emergency', price: 300.00 },
      { code: 'SVC-CARE-01', category: 'Care Program Billing', description: 'Diabetes & Hypertension Care Program (Monthly)', department: 'Care Programs', price: 350.00 },
      { code: 'SVC-SUB-01', category: 'Subscription Billing', description: 'MEDORA Wellness Annual Plan (Quarterly)', department: 'Subscriptions', price: 450.00 },
      { code: 'SVC-TELE-01', category: 'Telemedicine Billing', description: 'Video Teleconsultation (30 mins)', department: 'Telemedicine', price: 140.00 },
      { code: 'SVC-RPM-01', category: 'RPM Monitoring Charges', description: 'Remote BP & Glucose Telemetry (Monthly)', department: 'RPM', price: 200.00 },
      { code: 'SVC-HOME-01', category: 'Home Visit Charges', description: 'Clinician Home Visit & Assessment', department: 'Home Care', price: 320.00 },
      { code: 'SVC-REF-01', category: 'Referral Charges', description: 'Specialist Referral Coordination Fee', department: 'Referrals', price: 90.00 }
    ]
  };

  const patients = [
    {
      id: 'P-10294',
      universalMedoraId: 'MED-UNV-10294',
      localPatientId: 'SJ-PT-10294',
      facilityId: 'st-jude',
      mrn: 'MRN-10294',
      name: 'Marcus Vance',
      dob: '1968-04-12',
      age: 58,
      gender: 'Male',
      phone: '+1 (312) 555-2194',
      email: 'marcus.vance@example.com',
      address: '428 Elmwood Ave, Chicago, IL 60611',
      facility: 'St. Jude Medical Center',
      patientType: 'IPD',
      insuranceProvider: 'Apex Health Insurance',
      policyNumber: 'APX-88412-MV',
      loyaltyPoints: 1420,
      loyaltyTier: 'Tier 2 (Configured)'
    },
    {
      id: 'P-10419',
      universalMedoraId: 'MED-UNV-10419',
      localPatientId: 'SJ-PT-10419',
      facilityId: 'st-jude',
      mrn: 'MRN-10419',
      name: 'David Kim',
      dob: '1984-11-03',
      age: 42,
      gender: 'Male',
      phone: '+1 (312) 555-9182',
      email: 'david.kim@example.com',
      address: '1420 Lake Shore Dr, Chicago, IL 60610',
      facility: 'St. Jude Medical Center',
      patientType: 'OPD',
      insuranceProvider: 'Self-Pay',
      policyNumber: null,
      loyaltyPoints: 480,
      loyaltyTier: 'Tier 1 (Configured)'
    },
    {
      id: 'P-10711',
      universalMedoraId: 'MED-UNV-10711',
      localPatientId: 'SJ-PT-10711',
      facilityId: 'st-jude',
      mrn: 'MRN-10711',
      name: 'Olivia Wilson',
      dob: '2007-06-15',
      age: 19,
      gender: 'Female',
      phone: '+1 (312) 555-6391',
      email: 'olivia.wilson@example.com',
      address: '220 E Delaware Pl, Chicago, IL 60611',
      facility: 'St. Jude Medical Center',
      patientType: 'OPD',
      insuranceProvider: 'MedGuard National',
      policyNumber: 'MGD-20911-OW',
      loyaltyPoints: 890,
      loyaltyTier: 'Tier 2 (Configured)'
    },
    {
      id: 'P-10602',
      universalMedoraId: 'MED-UNV-10602',
      localPatientId: 'SJ-PT-10602',
      facilityId: 'st-jude',
      mrn: 'MRN-10602',
      name: 'Ethan Brooks',
      dob: '1959-07-30',
      age: 67,
      gender: 'Male',
      phone: '+1 (312) 555-7482',
      email: 'ethan.brooks@example.com',
      address: '710 N Dearborn St, Chicago, IL 60654',
      facility: 'St. Jude Medical Center',
      patientType: 'IPD',
      insuranceProvider: 'Apex Health Insurance',
      policyNumber: 'APX-44901-EB',
      loyaltyPoints: 2150,
      loyaltyTier: 'Tier 3 (Configured)'
    },
    {
      id: 'P-10603',
      universalMedoraId: 'MED-UNV-10603',
      localPatientId: 'SJ-PT-10603',
      facilityId: 'st-jude',
      mrn: 'MRN-10603',
      name: 'Charlotte Reed',
      dob: '1997-02-14',
      age: 29,
      gender: 'Female',
      phone: '+1 (312) 555-6303',
      email: 'charlotte.reed@example.com',
      address: '221 E Walton Pl, Chicago, IL 60611',
      facility: 'St. Jude Medical Center',
      patientType: 'OPD',
      insuranceProvider: 'Self-Pay',
      policyNumber: null,
      loyaltyPoints: 310,
      loyaltyTier: 'Tier 1 (Configured)'
    },
    {
      id: 'P-10822',
      universalMedoraId: 'MED-UNV-10822',
      localPatientId: 'SJ-PT-10822',
      facilityId: 'st-jude',
      mrn: 'MRN-10822',
      name: 'Samuel Mensah',
      dob: '1974-03-22',
      age: 52,
      gender: 'Male',
      phone: '+233 24 555 0182',
      email: 'samuel.mensah@example.com',
      address: '14 Independence Ave, Accra',
      facility: 'St. Jude Medical Center',
      patientType: 'OPD',
      insuranceProvider: 'NHIS / St. Jude Care',
      policyNumber: 'NHIS-99201-SM',
      loyaltyPoints: 1640,
      loyaltyTier: 'Tier 2 (Configured)'
    },
    {
      id: 'TEMP-ER-2026-01',
      universalMedoraId: null,
      temporaryPatientId: 'TEMP-ER-2026-01',
      localPatientId: 'SJ-ER-2026-01',
      facilityId: 'st-jude',
      mrn: 'TEMP-ER-2026-01',
      name: 'Unknown Emergency Patient',
      dob: null,
      age: 35,
      isEstimatedAge: true,
      gender: 'Male',
      phone: 'Not Available',
      email: '',
      address: 'Emergency Trauma Bay 2',
      facility: 'St. Jude Medical Center',
      patientType: 'Emergency',
      isEmergencyTemp: true,
      insuranceProvider: 'Pending Verification',
      policyNumber: null,
      loyaltyPoints: 0,
      loyaltyTier: 'None'
    }
  ];

  // OPD Encounters
  const opdEncounters = [
    {
      id: 'ENC-OPD-501',
      patientId: 'P-10419',
      patientName: 'David Kim',
      appointmentId: 'APT-2026-501',
      registrationDate: past4Days,
      doctor: 'Dr. Elena Rostova',
      department: 'General Medicine',
      consultationType: 'Specialist Consultation',
      date: today,
      time: '09:15 AM',
      consultationFee: 180.00,
      status: 'Consultation Completed',
      facilityId: 'st-jude'
    },
    {
      id: 'ENC-OPD-502',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      appointmentId: 'APT-2026-502',
      registrationDate: past4Days,
      doctor: 'Dr. Marcus Chen',
      department: 'Endocrinology',
      consultationType: 'Follow-up Consultation',
      date: today,
      time: '10:30 AM',
      consultationFee: 100.00,
      status: 'Consultation Completed',
      facilityId: 'st-jude'
    },
    {
      id: 'ENC-OPD-503',
      patientId: 'P-10603',
      patientName: 'Charlotte Reed',
      appointmentId: 'APT-2026-503',
      registrationDate: past7Days,
      doctor: 'Dr. Sarah Jenkins',
      department: 'Rheumatology',
      consultationType: 'Specialist Consultation',
      date: yesterday,
      time: '02:00 PM',
      consultationFee: 180.00,
      status: 'Consultation Completed',
      facilityId: 'st-jude'
    },
    {
      id: 'ENC-OPD-504',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      appointmentId: 'APT-2026-504',
      registrationDate: past7Days,
      doctor: 'Dr. Kwame Boateng',
      department: 'Telemedicine',
      consultationType: 'Teleconsultation',
      date: today,
      time: '11:45 AM',
      consultationFee: 140.00,
      status: 'Consultation Completed',
      facilityId: 'st-jude'
    }
  ];

  // IPD Admissions with Bed Occupancy History & Discharge Approval
  const admissions = [
    {
      id: 'ADM-101',
      encounterId: 'ENC-IPD-101',
      encounterType: 'IPD',
      patientId: 'P-10602',
      patientName: 'Ethan Brooks',
      facilityId: 'st-jude',
      admissionDate: `${past4Days} 08:30 AM`,
      admittingDoctor: 'Dr. Elena Rostova',
      department: 'Cardiology / IPD',
      ward: 'Ward C — Acute Observation',
      room: 'Room 101',
      bed: 'Bed C-04',
      dailyBedRate: 220.00,
      admissionStatus: 'Discharge Approved',
      dischargeApproval: {
        approved: true,
        approvedBy: 'Dr. Elena Rostova',
        approvalDate: `${today} 09:00 AM`,
        clinicalSummaryReady: true
      },
      finalInvoiceId: null,
      bedOccupancyHistory: [
        {
          id: 'BED-OCC-101-1',
          ward: 'ICU — Cardiac Care',
          room: 'ICU-02',
          bed: 'Bed ICU-02',
          bedCategory: 'ICU Bed',
          dailyRate: 950.00,
          startDate: `${past4Days} 08:30 AM`,
          endDate: `${past2Days} 08:30 AM`,
          days: 2,
          amount: 1900.00
        },
        {
          id: 'BED-OCC-101-2',
          ward: 'Ward C — Acute Observation',
          room: 'Room 101',
          bed: 'Bed C-04',
          bedCategory: 'General Ward',
          dailyRate: 220.00,
          startDate: `${past2Days} 08:30 AM`,
          endDate: `${today} 08:30 AM`,
          days: 2,
          amount: 440.00
        }
      ]
    },
    {
      id: 'ADM-102',
      encounterId: 'ENC-IPD-102',
      encounterType: 'IPD',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      facilityId: 'st-jude',
      admissionDate: `${past2Days} 02:30 PM`,
      admittingDoctor: 'Dr. Marcus Chen',
      department: 'Surgery / IPD',
      ward: 'Ward A — Male Medical/Surgical',
      room: 'Room 204',
      bed: 'Bed A-12',
      dailyBedRate: 420.00,
      admissionStatus: 'Admitted',
      dischargeApproval: {
        approved: false,
        approvedBy: null,
        approvalDate: null,
        clinicalSummaryReady: false
      },
      finalInvoiceId: null,
      bedOccupancyHistory: [
        {
          id: 'BED-OCC-102-1',
          ward: 'Ward C — Acute Observation',
          room: 'Room 105',
          bed: 'Bed C-09',
          bedCategory: 'General Ward',
          dailyRate: 220.00,
          startDate: `${past2Days} 02:30 PM`,
          endDate: `${yesterday} 02:30 PM`,
          days: 1,
          amount: 220.00
        },
        {
          id: 'BED-OCC-102-2',
          ward: 'Ward A — Male Medical/Surgical',
          room: 'Room 204',
          bed: 'Bed A-12',
          bedCategory: 'Private Room',
          dailyRate: 420.00,
          startDate: `${yesterday} 02:30 PM`,
          endDate: `${today} 02:30 PM (Ongoing)`,
          days: 1,
          amount: 420.00
        }
      ]
    },
    {
      id: 'ADM-109',
      encounterId: 'ENC-ER-109',
      encounterType: 'Emergency',
      patientId: 'TEMP-ER-2026-01',
      patientName: 'Unknown Emergency Patient',
      facilityId: 'st-jude',
      admissionDate: `${today} 07:45 AM`,
      admittingDoctor: 'Dr. Sarah Jenkins',
      department: 'Emergency',
      ward: 'Emergency Trauma Bay',
      room: 'Trauma Bay 2',
      bed: 'Bed ER-02',
      dailyBedRate: 220.00,
      admissionStatus: 'Admitted (Emergency)',
      dischargeApproval: {
        approved: false,
        approvedBy: null,
        approvalDate: null,
        clinicalSummaryReady: false
      },
      finalInvoiceId: null,
      bedOccupancyHistory: [
        {
          id: 'BED-OCC-109-1',
          ward: 'Emergency Trauma Bay',
          room: 'Trauma Bay 2',
          bed: 'Bed ER-02',
          bedCategory: 'Emergency Observation',
          dailyRate: 220.00,
          startDate: `${today} 07:45 AM`,
          endDate: 'Ongoing',
          days: 1,
          amount: 220.00
        }
      ]
    }
  ];

  // Captured Charges (BILL-P1-004 & Documented Charge Categories)
  const capturedCharges = [
    // David Kim (OPD - Ready for Billing / Uninvoiced)
    {
      id: 'CHG-2026-001',
      patientId: 'P-10419',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-501',
      sourcePortal: 'Doctor Portal',
      sourceEvent: 'Consultation Completed',
      sourceRef: 'CON-REF-501',
      category: 'Consultation Fee',
      description: 'Outpatient Specialist Consultation (Dr. Elena Rostova)',
      department: 'General Medicine',
      serviceDate: today,
      qty: 1,
      unitPrice: 180.00,
      amount: 180.00,
      status: 'Ready for Billing',
      invoiceId: null
    },
    {
      id: 'CHG-2026-002',
      patientId: 'P-10419',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-501',
      sourcePortal: 'Laboratory Portal',
      sourceEvent: 'Laboratory Test Ordered',
      sourceRef: 'LAB-ORD-882',
      category: 'Laboratory Charges',
      description: 'Comprehensive Metabolic Panel (CMP)',
      department: 'Laboratory',
      serviceDate: today,
      qty: 1,
      unitPrice: 160.00,
      amount: 160.00,
      status: 'Ready for Billing',
      invoiceId: null
    },
    {
      id: 'CHG-2026-003',
      patientId: 'P-10419',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-501',
      sourcePortal: 'Imaging Portal',
      sourceEvent: 'Imaging Test Ordered',
      sourceRef: 'IMG-ORD-914',
      category: 'Imaging Charges',
      description: 'Chest X-Ray (PA & Lateral) — Pending Scan',
      department: 'Imaging',
      serviceDate: today,
      qty: 1,
      unitPrice: 220.00,
      amount: 220.00,
      status: 'Pending Service',
      invoiceId: null
    },
    // Olivia Wilson (OPD - Invoiced)
    {
      id: 'CHG-2026-004',
      patientId: 'P-10711',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-502',
      sourcePortal: 'Reception Portal',
      sourceEvent: 'Appointment Completed',
      sourceRef: 'APT-REF-502',
      category: 'Follow-up Consultation',
      description: 'Endocrinology Follow-up Consultation',
      department: 'Endocrinology',
      serviceDate: today,
      qty: 1,
      unitPrice: 100.00,
      amount: 100.00,
      status: 'Invoiced',
      invoiceId: 'INV-2026-1001'
    },
    {
      id: 'CHG-2026-005',
      patientId: 'P-10711',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-502',
      sourcePortal: 'Imaging Portal',
      sourceEvent: 'Imaging Test Ordered',
      sourceRef: 'IMG-ORD-711',
      category: 'Imaging Charges',
      description: 'Neck & Parathyroid Ultrasound (Completed)',
      department: 'Imaging',
      serviceDate: today,
      qty: 1,
      unitPrice: 340.00,
      amount: 340.00,
      status: 'Invoiced',
      invoiceId: 'INV-2026-1001'
    },
    // Charlotte Reed (OPD - Paid via Reception + Pending Pharmacy)
    {
      id: 'CHG-2026-006',
      patientId: 'P-10603',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-503',
      sourcePortal: 'Reception Portal',
      sourceEvent: 'Patient Registration Completed',
      sourceRef: 'REG-REF-603',
      category: 'Consultation Fee',
      description: 'Rheumatology Specialist Consultation',
      department: 'Rheumatology',
      serviceDate: yesterday,
      qty: 1,
      unitPrice: 180.00,
      amount: 180.00,
      status: 'Invoiced',
      invoiceId: 'INV-2026-1002'
    },
    {
      id: 'CHG-2026-007',
      patientId: 'P-10603',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-503',
      sourcePortal: 'Pharmacy Portal',
      sourceEvent: 'Prescription Dispensed',
      sourceRef: 'RX-603-01',
      category: 'Pharmacy Charges',
      description: 'Dispensed Rheumatology Medication Pack',
      department: 'Pharmacy',
      serviceDate: yesterday,
      qty: 1,
      unitPrice: 145.00,
      amount: 145.00,
      status: 'Invoiced',
      invoiceId: 'INV-2026-1002'
    },
    // Ethan Brooks (IPD ADM-101 - Discharge Approved, Ready for Final Discharge Invoice)
    {
      id: 'CHG-2026-008',
      patientId: 'P-10602',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-101',
      sourcePortal: 'Reception Portal',
      sourceEvent: 'Admission Created',
      sourceRef: 'ADM-SETUP-101',
      category: 'Admission Charges',
      description: 'Inpatient Admission & File Setup',
      department: 'IPD',
      serviceDate: past4Days,
      qty: 1,
      unitPrice: 150.00,
      amount: 150.00,
      status: 'Captured',
      invoiceId: null
    },
    {
      id: 'CHG-2026-009',
      patientId: 'P-10602',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-101',
      sourcePortal: 'Imaging Portal',
      sourceEvent: 'Imaging Test Ordered',
      sourceRef: 'IMG-ORD-602',
      category: 'Imaging Charges',
      description: 'CT Pulmonary Angiography (Chest) — Completed',
      department: 'Imaging',
      serviceDate: past2Days,
      qty: 1,
      unitPrice: 1450.00,
      amount: 1450.00,
      status: 'Captured',
      invoiceId: null
    },
    {
      id: 'CHG-2026-010',
      patientId: 'P-10602',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-101',
      sourcePortal: 'Laboratory Portal',
      sourceEvent: 'Laboratory Test Ordered',
      sourceRef: 'LAB-ORD-602',
      category: 'Laboratory Charges',
      description: 'Complete Blood Count (CBC) & Differential',
      department: 'Laboratory',
      serviceDate: yesterday,
      qty: 2,
      unitPrice: 95.00,
      amount: 190.00,
      status: 'Captured',
      invoiceId: null
    },
    {
      id: 'CHG-2026-011',
      patientId: 'P-10602',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-101',
      sourcePortal: 'Nurse Portal',
      sourceEvent: 'Procedure Performed',
      sourceRef: 'NRS-BILL-602',
      category: 'Nursing Charges',
      description: 'Billable Inpatient Nursing Care (4 Days)',
      department: 'Nursing',
      serviceDate: today,
      qty: 4,
      unitPrice: 85.00,
      amount: 340.00,
      status: 'Captured',
      invoiceId: null
    },
    {
      id: 'CHG-2026-012',
      patientId: 'P-10602',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-101',
      sourcePortal: 'Pharmacy Portal',
      sourceEvent: 'Prescription Dispensed',
      sourceRef: 'RX-602-01',
      category: 'Pharmacy Charges',
      description: 'Inpatient Cardiac & Anticoagulant Medications',
      department: 'Pharmacy',
      serviceDate: yesterday,
      qty: 1,
      unitPrice: 290.00,
      amount: 290.00,
      status: 'Captured',
      invoiceId: null
    },
    // Marcus Vance (IPD ADM-102 - Active Inpatient)
    {
      id: 'CHG-2026-013',
      patientId: 'P-10294',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-102',
      sourcePortal: 'Doctor Portal',
      sourceEvent: 'Surgery Completed',
      sourceRef: 'SURG-294-01',
      category: 'Surgery Charges',
      description: 'Minor Orthopedic / Debridement Procedure',
      department: 'Surgery',
      serviceDate: yesterday,
      qty: 1,
      unitPrice: 1850.00,
      amount: 1850.00,
      status: 'Captured',
      invoiceId: null
    },
    {
      id: 'CHG-2026-014',
      patientId: 'P-10294',
      facilityId: 'st-jude',
      encounterId: 'ENC-IPD-102',
      sourcePortal: 'Nurse Portal',
      sourceEvent: 'Procedure Performed',
      sourceRef: 'SUP-294-01',
      category: 'Medical Supplies',
      description: 'Sterile Dressing & Consumables Pack',
      department: 'Nursing',
      serviceDate: today,
      qty: 2,
      unitPrice: 65.00,
      amount: 130.00,
      status: 'Captured',
      invoiceId: null
    },
    // Samuel Mensah (Telemedicine + Care Program + RPM)
    {
      id: 'CHG-2026-015',
      patientId: 'P-10822',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-504',
      sourcePortal: 'Doctor Portal',
      sourceEvent: 'Teleconsultation Completed',
      sourceRef: 'TELE-822-01',
      category: 'Telemedicine Billing',
      description: 'Video Teleconsultation (30 mins)',
      department: 'Telemedicine',
      serviceDate: today,
      qty: 1,
      unitPrice: 140.00,
      amount: 140.00,
      status: 'Invoiced',
      invoiceId: 'INV-2026-1003'
    },
    {
      id: 'CHG-2026-016',
      patientId: 'P-10822',
      facilityId: 'st-jude',
      encounterId: 'ENC-OPD-504',
      sourcePortal: 'Doctor Portal',
      sourceEvent: 'RPM Monitoring Activated',
      sourceRef: 'RPM-822-01',
      category: 'RPM Monitoring Charges',
      description: 'Remote BP & Glucose Telemetry (Monthly)',
      department: 'RPM',
      serviceDate: today,
      qty: 1,
      unitPrice: 200.00,
      amount: 200.00,
      status: 'Ready for Billing',
      invoiceId: null
    },
    // Unknown Emergency Patient (Exception / Emergency)
    {
      id: 'CHG-2026-017',
      patientId: 'TEMP-ER-2026-01',
      facilityId: 'st-jude',
      encounterId: 'ENC-ER-109',
      sourcePortal: 'Doctor Portal',
      sourceEvent: 'Admission Created',
      sourceRef: 'ER-TRIAGE-01',
      category: 'Emergency Consultation',
      description: 'Emergency Department Triage & Stabilization',
      department: 'Emergency',
      serviceDate: today,
      qty: 1,
      unitPrice: 250.00,
      amount: 250.00,
      status: 'Exception',
      invoiceId: null
    }
  ];

  // Invoices
  const invoices = [
    {
      id: 'INV-2026-1001',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      encounterId: 'ENC-OPD-502',
      facilityId: 'st-jude',
      department: 'Endocrinology / Imaging',
      invoiceType: 'OPD Invoice',
      date: today,
      dueDate: next7Days,
      items: [
        { chargeId: 'CHG-2026-004', description: 'Endocrinology Follow-up Consultation', qty: 1, unitPrice: 100.00, total: 100.00 },
        { chargeId: 'CHG-2026-005', description: 'Neck & Parathyroid Ultrasound', qty: 1, unitPrice: 340.00, total: 340.00 }
      ],
      subtotal: 440.00,
      discountAmount: 0.00,
      taxAmount: 0.00,
      totalAmount: 440.00,
      paidAmount: 200.00,
      outstandingBalance: 240.00,
      status: 'Partially Paid',
      createdBy: 'James Miller (Billing)',
      notes: 'Insurance claim submitted for remaining balance.'
    },
    {
      id: 'INV-2026-1002',
      patientId: 'P-10603',
      patientName: 'Charlotte Reed',
      encounterId: 'ENC-OPD-503',
      facilityId: 'st-jude',
      department: 'Rheumatology',
      invoiceType: 'OPD Invoice',
      date: yesterday,
      dueDate: today,
      items: [
        { chargeId: 'CHG-2026-006', description: 'Rheumatology Specialist Consultation', qty: 1, unitPrice: 180.00, total: 180.00 },
        { chargeId: 'CHG-2026-007', description: 'Dispensed Rheumatology Medication Pack', qty: 1, unitPrice: 145.00, total: 145.00 }
      ],
      subtotal: 325.00,
      discountAmount: 0.00,
      taxAmount: 0.00,
      totalAmount: 325.00,
      paidAmount: 325.00,
      outstandingBalance: 0.00,
      status: 'Paid',
      createdBy: 'Sarah Boateng (Reception)',
      notes: 'Generated and collected at Reception front desk.'
    },
    {
      id: 'INV-2026-1003',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      encounterId: 'ENC-OPD-504',
      facilityId: 'st-jude',
      department: 'Telemedicine',
      invoiceType: 'Care Program Invoice',
      date: today,
      dueDate: next14Days,
      items: [
        { chargeId: 'CHG-2026-015', description: 'Video Teleconsultation (30 mins)', qty: 1, unitPrice: 140.00, total: 140.00 },
        { chargeId: null, description: 'Diabetes & Hypertension Care Program (Monthly)', qty: 1, unitPrice: 350.00, total: 350.00 }
      ],
      subtotal: 490.00,
      discountAmount: 0.00,
      taxAmount: 0.00,
      totalAmount: 490.00,
      paidAmount: 490.00,
      outstandingBalance: 0.00,
      status: 'Paid',
      createdBy: 'James Miller (Billing)',
      notes: 'Referral-linked care program & teleconsultation.'
    },
    {
      id: 'INV-2026-1004',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      encounterId: 'ENC-IPD-102',
      facilityId: 'st-jude',
      department: 'Surgery / IPD',
      invoiceType: 'IPD Interim Invoice',
      date: past2Days,
      dueDate: yesterday,
      items: [
        { chargeId: null, description: 'Inpatient Admission & File Setup', qty: 1, unitPrice: 150.00, total: 150.00 },
        { chargeId: null, description: 'Pre-Op Chest X-Ray & Lab Panel', qty: 1, unitPrice: 380.00, total: 380.00 }
      ],
      subtotal: 530.00,
      discountAmount: 0.00,
      taxAmount: 0.00,
      totalAmount: 530.00,
      paidAmount: 0.00,
      outstandingBalance: 530.00,
      status: 'Unpaid',
      createdBy: 'James Miller (Billing)',
      notes: 'Overdue interim admission deposit invoice.'
    },
    {
      id: 'INV-2026-1005',
      patientId: 'P-10419',
      patientName: 'David Kim',
      encounterId: 'ENC-OPD-501',
      facilityId: 'st-jude',
      department: 'General Medicine',
      invoiceType: 'Subscription Invoice',
      date: past4Days,
      dueDate: next7Days,
      items: [
        { chargeId: null, description: 'MEDORA Wellness Annual Plan (Quarterly)', qty: 1, unitPrice: 450.00, total: 450.00 }
      ],
      subtotal: 450.00,
      discountAmount: 0.00,
      taxAmount: 0.00,
      totalAmount: 450.00,
      paidAmount: 0.00,
      outstandingBalance: 450.00,
      status: 'Draft',
      createdBy: 'James Miller (Billing)',
      notes: 'Draft subscription renewal awaiting patient confirmation.'
    }
  ];

  // Payments
  const payments = [
    {
      id: 'PAY-2026-301',
      invoiceId: 'INV-2026-1001',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      facilityId: 'st-jude',
      department: 'Endocrinology / Imaging',
      method: 'Mobile Money',
      amount: 200.00,
      date: `${today} 10:55 AM`,
      transactionRef: 'MOMO-8829104',
      collectedBy: 'James Miller',
      collectionSource: 'Billing',
      status: 'Paid',
      receiptId: 'RCP-2026-301',
      notes: 'Initial copay collected at Billing desk.'
    },
    {
      id: 'PAY-2026-302',
      invoiceId: 'INV-2026-1002',
      patientId: 'P-10603',
      patientName: 'Charlotte Reed',
      facilityId: 'st-jude',
      department: 'Rheumatology',
      method: 'Cash',
      amount: 325.00,
      date: `${today} 02:35 PM`,
      transactionRef: 'CASH-REC-991',
      collectedBy: 'Sarah Boateng',
      collectionSource: 'Reception',
      status: 'Paid',
      receiptId: 'RCP-2026-302',
      notes: 'Full payment collected by Reception.'
    },
    {
      id: 'PAY-2026-303',
      invoiceId: 'INV-2026-1003',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      facilityId: 'st-jude',
      department: 'Telemedicine',
      method: 'Credit Card',
      amount: 490.00,
      date: `${today} 12:10 PM`,
      transactionRef: 'CARD-SIM-4410',
      collectedBy: 'James Miller',
      collectionSource: 'Billing',
      status: 'Paid',
      receiptId: 'RCP-2026-303',
      notes: 'Referral-linked payment.'
    },
    {
      id: 'PAY-2026-304',
      invoiceId: 'INV-2026-1004',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      facilityId: 'st-jude',
      department: 'Surgery / IPD',
      method: 'Bank Transfer',
      amount: 530.00,
      date: `${today} 08:40 AM`,
      transactionRef: 'BNK-ERR-7721',
      collectedBy: 'James Miller',
      collectionSource: 'Billing',
      status: 'Failed',
      receiptId: null,
      notes: 'Transfer reference rejected by bank gateway (simulated).'
    },
    {
      id: 'PAY-2026-305',
      invoiceId: 'INV-2026-1001',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      facilityId: 'st-jude',
      department: 'Endocrinology / Imaging',
      method: 'Bank Transfer',
      amount: 240.00,
      date: `${today} 01:15 PM`,
      transactionRef: 'BNK-PEND-5509',
      collectedBy: 'James Miller',
      collectionSource: 'Billing',
      status: 'Pending',
      receiptId: null,
      notes: 'Bank transfer initiated; awaiting clearing confirmation.'
    }
  ];

  // Receipts
  const receipts = [
    {
      id: 'RCP-2026-301',
      paymentId: 'PAY-2026-301',
      invoiceId: 'INV-2026-1001',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      facilityId: 'st-jude',
      amount: 200.00,
      method: 'Mobile Money',
      date: `${today} 10:55 AM`,
      issuedBy: 'James Miller',
      reprintCount: 0
    },
    {
      id: 'RCP-2026-302',
      paymentId: 'PAY-2026-302',
      invoiceId: 'INV-2026-1002',
      patientId: 'P-10603',
      patientName: 'Charlotte Reed',
      facilityId: 'st-jude',
      amount: 325.00,
      method: 'Cash',
      date: `${yesterday} 02:35 PM`,
      issuedBy: 'Sarah Boateng (Reception)',
      reprintCount: 1
    },
    {
      id: 'RCP-2026-303',
      paymentId: 'PAY-2026-303',
      invoiceId: 'INV-2026-1003',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      facilityId: 'st-jude',
      amount: 490.00,
      method: 'Credit Card',
      date: `${today} 12:10 PM`,
      issuedBy: 'James Miller',
      reprintCount: 0
    }
  ];

  // Refunds
  const refunds = [
    {
      id: 'REF-2026-01',
      patientId: 'P-10603',
      patientName: 'Charlotte Reed',
      invoiceId: 'INV-2026-1002',
      paymentId: 'PAY-2026-302',
      eligibleAmount: 325.00,
      requestedAmount: 45.00,
      reason: 'Medication pack partial return (unopened item)',
      requestedBy: 'Sarah Boateng (Reception)',
      requestDate: today,
      status: 'Pending Approval',
      approvedBy: null,
      processedBy: null,
      processedDate: null,
      refundTxRef: null,
      refundMethod: null
    },
    {
      id: 'REF-2026-02',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      invoiceId: 'INV-2026-1003',
      paymentId: 'PAY-2026-303',
      eligibleAmount: 490.00,
      requestedAmount: 50.00,
      reason: 'Duplicate registration adjustment',
      requestedBy: 'James Miller',
      requestDate: past4Days,
      status: 'Completed',
      approvedBy: 'Grace Mensah (Finance Lead)',
      processedBy: 'James Miller',
      processedDate: today,
      refundTxRef: 'RFD-TX-9002',
      refundMethod: 'Cash'
    }
  ];

  // Discounts
  const discounts = [
    {
      id: 'DSC-2026-01',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      invoiceId: 'INV-2026-1004',
      discountType: 'Care Program Discount',
      valueType: 'Fixed Amount',
      value: 50.00,
      calculatedAmount: 50.00,
      reason: 'Enrolled Chronic Care member benefit',
      requestedBy: 'James Miller',
      requestDate: today,
      status: 'Pending Approval',
      approvedBy: null
    },
    {
      id: 'DSC-2026-02',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      invoiceId: 'INV-2026-1003',
      discountType: 'Staff Discount',
      valueType: 'Percentage',
      value: 10,
      calculatedAmount: 49.00,
      reason: 'Hospital affiliate courtesy discount',
      requestedBy: 'James Miller',
      requestDate: past4Days,
      status: 'Approved',
      approvedBy: 'Grace Mensah (Finance Lead)'
    }
  ];

  // Insurance Claims
  const insuranceClaims = [
    {
      id: 'CLM-2026-401',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      provider: 'MedGuard National',
      policyRef: 'MGD-20911-OW',
      invoiceId: 'INV-2026-1001',
      claimedAmount: 240.00,
      approvedAmount: 0.00,
      settledAmount: 0.00,
      outstandingBalance: 0.00,
      status: 'Pending',
      submissionDate: today,
      recordedBy: 'James Miller',
      insurerRef: null,
      decisionDate: null,
      rejectionReason: null,
      notes: 'Submitted for outpatient ultrasound balance.'
    },
    {
      id: 'CLM-2026-402',
      patientId: 'P-10602',
      patientName: 'Ethan Brooks',
      provider: 'Apex Health Insurance',
      policyRef: 'APX-44901-EB',
      invoiceId: 'ADM-101 (Pre-Auth)',
      claimedAmount: 1900.00,
      approvedAmount: 1650.00,
      settledAmount: 0.00,
      outstandingBalance: 1650.00,
      status: 'Approved',
      submissionDate: past2Days,
      recordedBy: 'James Miller',
      insurerRef: 'APX-AUTH-7721',
      decisionDate: yesterday,
      rejectionReason: null,
      notes: 'ICU stay pre-authorization approved; awaiting insurer remittance.'
    },
    {
      id: 'CLM-2026-403',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      provider: 'Apex Health Insurance',
      policyRef: 'APX-88412-MV',
      invoiceId: 'INV-2026-1004',
      claimedAmount: 530.00,
      approvedAmount: 0.00,
      settledAmount: 0.00,
      outstandingBalance: 0.00,
      status: 'Rejected',
      submissionDate: yesterday,
      recordedBy: 'James Miller',
      insurerRef: 'APX-REJ-1102',
      decisionDate: today,
      rejectionReason: 'Missing pre-authorization code for elective admission.',
      notes: 'Rejected by insurer; invoice remains tracked in patient AR.'
    }
  ];

  // Accounts Payable (Supplier Invoices)
  const accountsPayable = [
    {
      id: 'AP-2026-01',
      vendorName: 'MedSupply Ghana Ltd.',
      invoiceRef: 'MS-INV-8812',
      category: 'Medical Supplies & Consumables',
      invoiceDate: past7Days,
      dueDate: next7Days,
      scheduledDate: next7Days,
      payableAmount: 4200.00,
      amountPaid: 2000.00,
      outstandingAmount: 2200.00,
      status: 'Partially Paid',
      notes: 'Initial 50% installment paid.'
    },
    {
      id: 'AP-2026-02',
      vendorName: 'BioLab Reagents Co.',
      invoiceRef: 'BLR-2026-119',
      category: 'Laboratory Reagents',
      invoiceDate: past4Days,
      dueDate: today,
      scheduledDate: null,
      payableAmount: 1850.00,
      amountPaid: 0.00,
      outstandingAmount: 1850.00,
      status: 'Due',
      notes: 'Due today.'
    },
    {
      id: 'AP-2026-03',
      vendorName: 'Accra Medical Gases',
      invoiceRef: 'AMG-5501',
      category: 'ICU Oxygen & Gases',
      invoiceDate: past7Days,
      dueDate: past2Days,
      scheduledDate: past2Days,
      payableAmount: 1100.00,
      amountPaid: 1100.00,
      outstandingAmount: 0.00,
      status: 'Paid',
      notes: 'Settled in full.'
    }
  ];

  const vendorPayments = [
    {
      id: 'VP-2026-01',
      apId: 'AP-2026-01',
      vendorName: 'MedSupply Ghana Ltd.',
      invoiceRef: 'MS-INV-8812',
      amount: 2000.00,
      method: 'Bank Transfer',
      date: past4Days,
      bankRef: 'GCB-VND-4401',
      recordedBy: 'James Miller',
      status: 'Paid',
      notes: 'Partial vendor payment'
    },
    {
      id: 'VP-2026-02',
      apId: 'AP-2026-03',
      vendorName: 'Accra Medical Gases',
      invoiceRef: 'AMG-5501',
      amount: 1100.00,
      method: 'Bank Transfer',
      date: past2Days,
      bankRef: 'GCB-VND-4489',
      recordedBy: 'James Miller',
      status: 'Paid',
      notes: 'Full settlement'
    }
  ];

  // Cash Management
  const counters = [
    { id: 'CTR-MAIN', name: 'Main Billing Counter', department: 'Billing', staffId: 'BILL-2026-018', drawerId: 'DRW-MAIN' },
    { id: 'CTR-REC', name: 'Reception Counter', department: 'Reception', staffId: 'REC-2026-011', drawerId: 'DRW-REC' },
    { id: 'CTR-PHARM', name: 'Pharmacy Counter', department: 'Pharmacy', staffId: 'PHR-2026-006', drawerId: 'DRW-PHARM' },
    { id: 'CTR-OPD', name: 'OPD Cashier', department: 'OPD', staffId: 'OPD-2026-008', drawerId: 'DRW-OPD' },
    { id: 'CTR-ER', name: 'Emergency Counter', department: 'Emergency', drawerId: 'DRW-ER' }
  ].map(counter => ({ ...counter, facilityId: 'st-jude' }));

  const staffSchedulingDemo = {
    facilityId: 'st-jude',
    timeZone: 'Africa/Accra',
    schedules: {
      'BILL-2026-018': { adminStaffId: 'STF-ADM-02', days: [1, 2, 3, 4, 5, 6], hours: staffProfile.workingHours, approverId: 'BILL-2026-004' }
    },
    leaveTypes: ['Casual Leave', 'Sick Leave', 'Annual Leave', 'Emergency Leave'],
    holidays: ['2026-12-25', '2026-12-26', '2027-01-01'],
    halfDay: true,
    exampleRequests: [
      { id: 'LV-DEMO-01', type: 'Annual Leave', from: '2026-11-23', to: '2026-11-23', totalDays: 1,
        requestedAt: '2026-11-17T09:00:00Z', status: 'Approved', reason: 'Demonstration planned leave.',
        decidedAt: '2026-11-18T10:00:00Z', decisionReason: 'Coverage arranged.' },
      { id: 'LV-DEMO-02', type: 'Casual Leave', from: '2026-12-08', to: '2026-12-08', totalDays: 1,
        requestedAt: '2026-12-03T09:00:00Z', status: 'Pending Approval', reason: 'Demonstration personal leave.' }
    ]
  };

  const emergencyAdmissionDemo = {
    sourceRef: 'DEMO-RECEPTION-ADMISSION-109', sourceEncounterId: 'ENC-ER-109',
    admissionId: 'ADM-109-IPD', encounterId: 'ENC-IPD-109', allocationPolicy: 'Keep Original Encounter'
  };

  const serviceOrders = [
    { id: 'LAB-ORD-915', patientId: 'P-10419', encounterId: 'ENC-OPD-501', serviceCode: 'SVC-LAB-CBC', source: 'Laboratory (demo)' },
    { id: 'PHR-ISS-511', patientId: 'P-10602', encounterId: 'ENC-IPD-101', serviceCode: 'SVC-PHM-01', source: 'Pharmacy (demo)' },
    { id: 'ER-ORD-109', patientId: 'TEMP-ER-2026-01', encounterId: 'ENC-ER-109', serviceCode: 'SVC-PROC-01', source: 'Emergency (demo)' }
  ].map(order => ({ ...order, facilityId: 'st-jude', date: today, quantity: 1 }));

  const cashState = {
    shifts: [{ id: 'SHIFT-DEMO-MAIN', cashierId: 'BILL-2026-018', counterId: 'CTR-MAIN', drawerId: 'DRW-MAIN',
      facilityId: 'st-jude', openingBalance: 1500, date: today, openedAt: `${today} 08:00 AM`, status: 'Open Shift' }],
    openingBalance: 1500.00,
    drawers: [
      { id: 'DRW-MAIN', name: 'Main Billing & Cashier Drawer', facilityId: 'st-jude', openingBalance: 1500.00 }
    ].concat(counters.slice(1).map(c => ({ id: c.drawerId, name: c.name, facilityId: c.facilityId, openingBalance: 0 }))),
    deposits: [
      { id: 'DEP-2026-01', drawerId: 'DRW-MAIN', date: today, time: `${today} 01:00 PM`, amount: 800.00, bankRef: 'GCB-DEP-9901', recordedBy: 'James Miller', status: 'Recorded', notes: 'Afternoon bank vault deposit' }
    ],
    adjustments: [
      { id: 'ADJ-2026-01', drawerId: 'DRW-MAIN', date: today, time: `${today} 10:15 AM`, direction: 'Cash Out', type: 'Petty Cash Float', amount: -50.00, reason: 'Receipt printer paper rolls', recordedBy: 'James Miller', status: 'Recorded' }
    ],
    reconciliations: [
      {
        id: 'EOD-2026-01',
        drawerId: 'DRW-MAIN',
        date: yesterday,
        openingBalance: 1200.00,
        cashCollections: 325.00,
        cashDeposits: 0.00,
        cashAdjustments: -25.00,
        cashRefunds: 0.00,
        expectedClosing: 1500.00,
        actualCounted: 1500.00,
        difference: 0.00,
        reason: 'Balanced',
        closedBy: 'James Miller',
        closedAt: `${yesterday} 05:15 PM`,
        status: 'Balanced'
      }
    ]
  };

  // Financial Approvals Queue
  const financialApprovals = [
    {
      id: 'APR-2026-01',
      requestType: 'Refund Approval',
      sourceId: 'REF-2026-01',
      patientId: 'P-10603',
      patientName: 'Charlotte Reed',
      amount: 45.00,
      requestedBy: 'Sarah Boateng (Reception)',
      requesterRole: 'Reception Cashier',
      requestDate: today,
      reason: 'Medication pack partial return (unopened item)',
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    },
    {
      id: 'APR-2026-02',
      requestType: 'Discount Approval',
      sourceId: 'DSC-2026-01',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      amount: 50.00,
      requestedBy: 'James Miller',
      requesterRole: 'Senior Billing Officer',
      requestDate: today,
      reason: 'Enrolled Chronic Care member benefit',
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    },
    {
      id: 'APR-2026-03',
      requestType: 'Insurance Claim Approval',
      sourceId: 'CLM-2026-401',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      amount: 240.00,
      requestedBy: 'Sarah Boateng (Reception)',
      requesterRole: 'Reception Cashier',
      requestDate: today,
      reason: 'Internal review for MedGuard National ultrasound claim',
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    },
    {
      id: 'APR-2026-04',
      requestType: 'Bill Cancellation',
      sourceId: 'INV-2026-1004',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      amount: 530.00,
      requestedBy: 'Sarah Boateng (Reception)',
      requesterRole: 'Reception Cashier',
      requestDate: today,
      reason: 'Duplicate interim pre-op billing request (awaiting finance review)',
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    },
    {
      id: 'APR-2026-05',
      requestType: 'Payment Void',
      sourceId: 'PAY-2026-301',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      amount: 200.00,
      requestedBy: 'Sarah Boateng (Reception)',
      requesterRole: 'Reception Cashier',
      requestDate: today,
      reason: 'Verify Mobile Money settlement reversal request',
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    }
  ];

  // Referral Revenue Attribution (BILL-P1-027)
  const referralAttributions = [
    {
      id: 'REF-ATT-01',
      referralRef: 'MED-REF-2026-881',
      token: 'TKN-DR-BOATENG-881',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      referringProfessional: 'Dr. Kwame Boateng',
      originatingFacility: 'Ridge Specialist Clinic (Off-Platform)',
      receivingFacility: 'St. Jude Medical Center',
      linkedService: 'Teleconsultation & Care Program',
      linkedTransaction: 'INV-2026-1003',
      attributedRevenue: 490.00,
      splitAgreementId: 'SPL-AGR-01',
      status: 'Attributed'
    },
    {
      id: 'REF-ATT-02',
      referralRef: 'MED-REF-2026-904',
      token: 'TKN-DR-WARD-904',
      patientId: 'P-10419',
      patientName: 'David Kim',
      referringProfessional: 'Dr. Susan Ward',
      originatingFacility: 'Metro General Hospital',
      receivingFacility: 'St. Jude Medical Center',
      linkedService: 'Specialist Consultation & Lab',
      linkedTransaction: 'ENC-OPD-501',
      attributedRevenue: 340.00,
      splitAgreementId: 'SPL-AGR-02',
      status: 'Pending Invoice'
    }
  ];

  // Revenue Split Agreements (BILL-P1-028)
  const revenueSplitAgreements = [
    {
      id: 'SPL-AGR-01',
      partnerName: 'Dr. Kwame Boateng (Independent Practice)',
      contextType: 'Independent Professional vs. Hospital',
      hospitalShareLabel: 'Configured Hospital Share (Demo)',
      partnerShareLabel: 'Configured Partner Share (Demo)',
      effectiveDate: '2026-01-01',
      version: 'v1.2',
      status: 'Active & Confirmed',
      lastConfirmedBy: 'Grace Mensah (Finance Lead)'
    },
    {
      id: 'SPL-AGR-02',
      partnerName: 'Metro General Hospital Referral Network',
      contextType: 'Inter-Facility Referral',
      hospitalShareLabel: 'Configured Receiving Share (Demo)',
      partnerShareLabel: 'Configured Originating Share (Demo)',
      effectiveDate: '2026-03-01',
      version: 'v1.0',
      status: 'Active & Confirmed',
      lastConfirmedBy: 'Grace Mensah (Finance Lead)'
    }
  ];

  // Loyalty Transactions (BILL-P1-025)
  const loyaltyTransactions = [
    { id: 'LYL-01', patientId: 'P-10822', patientName: 'Samuel Mensah', type: 'Earned', points: 49, ref: 'PAY-2026-303', date: today, note: 'Points accumulated on Care Program payment' },
    { id: 'LYL-02', patientId: 'P-10602', patientName: 'Ethan Brooks', type: 'Earned', points: 150, ref: 'ADM-101', date: past2Days, note: 'Inpatient loyalty credit' },
    { id: 'LYL-03', patientId: 'P-10711', patientName: 'Olivia Wilson', type: 'Redeemed', points: -100, ref: 'INV-2026-1001', date: past4Days, note: 'Redeemed against wellness check' }
  ];

  // Billing Users (BILL-P1-022)
  const billingUsers = [
    { id: 'USR-01', name: 'James Miller', staffId: 'BILL-2026-018', email: 'james.miller@stjude-health.org', phone: '+233 24 555 0144', facility: 'St. Jude Medical Center', department: 'Billing & Finance', role: 'Senior Billing Officer', status: 'Active', lastActivity: `${today} 09:00 AM`, permissions: ['View Patient Billing', 'Generate Invoices', 'Finalize Invoices', 'Record Payments', 'Issue Receipts', 'Request Refunds', 'Request Discounts', 'Review Financial Approvals', 'View Financial Reports', 'Export Reports', 'View Audit Logs', 'Manage Billing Users', 'Manage Billing Configuration'] },
    { id: 'USR-02', name: 'Grace Mensah', staffId: 'BILL-2026-004', email: 'grace.mensah@stjude-health.org', phone: '+233 24 555 0104', facility: 'St. Jude Medical Center', department: 'Billing & Finance', role: 'Finance Manager / Approver', status: 'Active', lastActivity: `${today} 11:20 AM`, permissions: ['View Patient Billing', 'Generate Invoices', 'Finalize Invoices', 'Record Payments', 'Approve Refunds', 'Process Approved Refunds', 'Approve Discounts', 'Authorize Invoice Cancellation', 'Void Payments', 'Review Financial Approvals', 'View Financial Reports', 'Export Reports', 'View Audit Logs', 'Manage Billing Users', 'Manage Billing Configuration'] },
    { id: 'USR-03', name: 'Sarah Boateng', staffId: 'REC-2026-011', email: 'sarah.boateng@stjude-health.org', phone: '+233 24 555 0111', facility: 'St. Jude Medical Center', department: 'Reception & Front Desk', role: 'Reception Cashier (Limited)', status: 'Active', lastActivity: `${yesterday} 02:35 PM`, permissions: ['View Patient Billing', 'Generate Invoices', 'Record Payments', 'Issue Receipts', 'Request Refunds'] },
    { id: 'USR-04', name: 'Ama Owusu', staffId: 'PHR-2026-006', facility: 'St. Jude Medical Center', department: 'Pharmacy', role: 'Pharmacy Cashier', status: 'Active', permissions: ['Record Payments', 'Issue Receipts'] },
    { id: 'USR-05', name: 'Kwame Asare', staffId: 'OPD-2026-008', facility: 'St. Jude Medical Center', department: 'OPD', role: 'OPD Cashier', status: 'Active', permissions: ['Record Payments', 'Issue Receipts'] }
  ];

  // Billing Configuration (BILL-P1-015 & BILL-P1-023)
  const billingConfig = {
    currency: 'GHS',
    currencySymbol: 'GHS ',
    invoicePrefix: 'INV-2026-',
    nextInvoiceSeq: 1006,
    receiptPrefix: 'RCP-2026-',
    nextReceiptSeq: 304,
    financialYear: '2026 (Jan – Dec)',
    taxEnabled: false,
    taxLabel: 'Healthcare VAT (Configurable Demo)',
    taxRatePercent: 0.0,
    bankAccounts: [
      { id: 'BANK-DEMO-01', facilityId: 'st-jude', bank: 'Medora Demonstration Bank', holder: 'St. Jude Medical Center', maskedNumber: '•••• 0190', branch: 'Ridge', active: true }
    ],
    partialDayBedPolicy: 'Configurable (Client Confirmation Pending)',
    loyaltyConversionRule: 'Configurable (Client Confirmation Pending)',
    loyaltyDemoConfig: {
      enabled: true,
      isDemoConfig: true,
      pointsPerGhs: 10, // Demo: 10 pts = GHS 1.00 (pending client policy confirmation)
      maxRedemptionPercentOfInvoice: 50,
      minRedeemPoints: 10
    },
    paymentMethodConfig: [
      { method: 'Cash', enabled: true, refRequired: false },
      { method: 'Mobile Money', enabled: true, refRequired: true },
      { method: 'Credit Card', enabled: true, refRequired: true },
      { method: 'Debit Card', enabled: true, refRequired: true },
      { method: 'Bank Transfer', enabled: true, refRequired: true },
      { method: 'Insurance Payment', enabled: true, refRequired: true }
    ]
  };

  // Notifications (BILL-P1-020)
  const notifications = [
    { id: 'NTF-01', type: 'Failed Payment', title: 'Failed Bank Transfer', message: 'PAY-2026-304 (GHS 530.00) for Marcus Vance failed gateway validation.', relatedId: 'PAY-2026-304', time: '08:42 AM', date: today, read: false, route: 'payments-receipts?tab=failed' },
    { id: 'NTF-02', type: 'Discharge Ready', title: 'Discharge Approved — Final Bill Ready', message: 'Dr. Elena Rostova approved discharge for Ethan Brooks (ADM-101). Consolidate final invoice.', relatedId: 'ADM-101', time: '09:05 AM', date: today, read: false, route: 'patient-billing?tab=ipd' },
    { id: 'NTF-03', type: 'Refund Request', title: 'Refund Approval Pending', message: 'REF-2026-01 (GHS 45.00) requested by Reception for Charlotte Reed.', relatedId: 'REF-2026-01', time: '10:15 AM', date: today, read: false, route: 'financial-approvals' },
    { id: 'NTF-04', type: 'Payment Received', title: 'Mobile Money Payment Recorded', message: 'GHS 200.00 received from Olivia Wilson (INV-2026-1001).', relatedId: 'INV-2026-1001', time: '10:55 AM', date: today, read: true, route: 'payments-receipts?tab=history' },
    { id: 'NTF-05', type: 'Insurance Claim Update', title: 'Claim Approved', message: 'Apex Health approved GHS 1,650.00 for Ethan Brooks (CLM-2026-402).', relatedId: 'CLM-2026-402', time: 'Yesterday', date: yesterday, read: true, route: 'insurance-claims' }
  ];

  // Audit Log (BILL-P1-021 — Read-only append-only)
  const auditLogs = [
    { id: 'AUD-1001', user: 'James Miller', role: 'Senior Billing Officer', category: 'User Login', action: 'Workstation Sign In', relatedRecord: 'BILL-2026-018', facility: 'St. Jude Medical Center', timestamp: `${today} 08:05 AM`, description: 'Authenticated via MFA OTP (Demo).' },
    { id: 'AUD-1002', user: 'James Miller', role: 'Senior Billing Officer', category: 'Payment Collection', action: 'Payment Recorded', relatedRecord: 'PAY-2026-301', facility: 'St. Jude Medical Center', timestamp: `${today} 10:55 AM`, description: 'Collected GHS 200.00 via Mobile Money for INV-2026-1001.' },
    { id: 'AUD-1003', user: 'Sarah Boateng', role: 'Reception Cashier', category: 'Invoice Creation', action: 'OPD Invoice Generated', relatedRecord: 'INV-2026-1002', facility: 'St. Jude Medical Center', timestamp: `${yesterday} 02:30 PM`, description: 'Generated OPD invoice for Charlotte Reed (GHS 325.00).' },
    { id: 'AUD-1004', user: 'Grace Mensah', role: 'Finance Manager', category: 'Discount Approval', action: 'Discount Approved', relatedRecord: 'DSC-2026-02', facility: 'St. Jude Medical Center', timestamp: `${past4Days} 04:10 PM`, description: 'Approved 10% staff discount for Samuel Mensah.' },
    { id: 'AUD-1005', user: 'Grace Mensah', role: 'Finance Manager', category: 'Refund Processing', action: 'Refund Processed', relatedRecord: 'REF-2026-02', facility: 'St. Jude Medical Center', timestamp: `${past2Days} 11:00 AM`, description: 'Processed GHS 50.00 refund for Samuel Mensah.' }
  ];

  const settings = {
    notifyPaymentReceived: true,
    notifyOutstandingPayment: true,
    notifyRefundRequests: true,
    notifyDiscountApprovals: true,
    notifyInsuranceClaims: true,
    notifyFailedPayments: true,
    language: 'English (US / Ghana)',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '12-Hour (AM/PM)',
    compactTables: true
  };

  const supportTickets = [
    { id: 'TKT-BILL-104', subject: 'Mobile Money settlement reference delay', category: 'Payment Collection', priority: 'Routine', status: 'In Progress', date: yesterday }
  ];

  const supportData = {
    categories: [
      { id: 'opd-ipd', name: 'OPD & IPD Billing Workflow', count: '6 Guides', icon: 'patients', summary: 'How outpatient consultation invoices, inpatient bed occupancy charges, and consolidated discharge billing work across Reception, Doctor, and Billing.' },
      { id: 'invoices-pay', name: 'Invoices, Payments & Receipts', count: '5 Guides', icon: 'invoices', summary: 'Generating invoices from captured charges, recording full/partial/split payments, and reprinting duplicate receipts without duplicating payments.' },
      { id: 'refunds-disc', name: 'Refunds, Discounts & Approvals', count: '4 Guides', icon: 'approvals', summary: 'Submitting refund or discount requests, routing to Financial Approvals, and preventing unauthorized self-approval.' },
      { id: 'cash-recon', name: 'Cash Management & EOD Closing', count: '3 Guides', icon: 'cash', summary: 'Tracking opening cash, deposits, adjustments, and reconciling expected vs. counted cash at end of day.' }
    ],
    faqs: [
      { q: 'Can Billing staff modify configured service prices or bed rates?', a: 'No. Facility service prices and daily bed rates are read-only for ordinary billing staff and receptionists to ensure consistent institutional pricing.' },
      { q: 'How are bed transfer charges calculated?', a: 'Each bed occupancy period is preserved with its own start/end timestamp and applicable daily rate. Transfers never overwrite previous occupancy rates.' },
      { q: 'What happens if Reception has already generated an invoice or collected payment?', a: 'MEDORA Billing Portal displays the exact same invoice and payment record (tagged with Collection Source: Reception) and prevents duplicate invoice generation.' },
      { q: 'Can Billing approve clinical discharge or release a bed?', a: 'No. Clinical discharge is approved by the Doctor, and bed release is coordinated by Reception. Billing consolidates charges and issues the final discharge invoice.' }
    ]
  };

  return {
    today,
    yesterday,
    past2Days,
    past4Days,
    past7Days,
    next7Days,
    next14Days,
    staffProfile,
    facilities,
    facilityServicePricing,
    patients,
    opdEncounters,
    admissions,
    capturedCharges,
    invoices,
    payments,
    receipts,
    refunds,
    discounts,
    insuranceClaims,
    accountsPayable,
    vendorPayments,
    cashState,
    counters,
    staffSchedulingDemo,
    emergencyAdmissionDemo,
    serviceOrders,
    financialApprovals,
    referralAttributions,
    revenueSplitAgreements,
    loyaltyTransactions,
    billingUsers,
    billingConfig,
    notifications,
    auditLogs,
    settings,
    supportTickets,
    supportData
  };
})();
