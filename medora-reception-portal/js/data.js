/**
 * MEDORA RECEPTION PORTAL — CENTRALIZED FICTIONAL DATASET
 * Fictional demonstration data for 3 healthcare facilities:
 * 1) st-jude: St. Jude Medical Center
 * 2) metro-gen: Metro General Hospital
 * 3) highland: Medora Highland Clinic
 * 
 * All records, patient identities, numbers, and references are simulated.
 * Complies with strict reception data-masking boundaries.
 */

window.MedoraData = (function() {
  'use strict';

  // Dynamic relative date generator
  function getRelDate(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  const today = getRelDate(0);
  const yesterday = getRelDate(-1);
  const tomorrow = getRelDate(1);
  const next2Days = getRelDate(2);
  const next3Days = getRelDate(3);
  const next5Days = getRelDate(5);
  const next7Days = getRelDate(7);
  const past2Days = getRelDate(-2);
  const past3Days = getRelDate(-3);
  const past5Days = getRelDate(-5);
  const past7Days = getRelDate(-7);

  // 1. Facilities
  const facilities = [
    {
      id: 'st-jude',
      name: 'St. Jude Medical Center',
      type: 'Tertiary Teaching Hospital',
      address: '742 Healthcare Blvd, Chicago, IL 60611 / Ridge Accra Campus',
      phone: '+1 (312) 555-0190 / +233 30 255 0190',
      activeStatus: true,
      department: 'Central Reception & Patient Access'
    },
    {
      id: 'metro-gen',
      name: 'Metro General Hospital',
      type: 'Acute Inpatient Center',
      address: '1050 Metro Way, Chicago, IL 60614 / Airport Residential Campus',
      phone: '+1 (312) 555-0240 / +233 30 255 0240',
      activeStatus: true,
      department: 'Emergency & Inpatient Admissions'
    },
    {
      id: 'highland',
      name: 'Medora Highland Clinic',
      type: 'Ambulatory Specialty Clinic',
      address: '320 Highland Park Ave, Evanston, IL 60201 / East Legon Outpost',
      phone: '+1 (847) 555-0310 / +233 30 255 0310',
      activeStatus: true,
      department: 'Outpatient Specialty Front Desk'
    }
  ];

  // Default Receptionist Profile
  const receptionistProfile = {
    name: 'Olivia Carter',
    staffId: 'REC-2026-014',
    role: 'Senior Receptionist',
    department: 'Patient Access & Front Desk Operations',
    facilityId: 'st-jude',
    facilityName: 'St. Jude Medical Center',
    shift: '07:30 AM – 04:30 PM (Morning Shift)',
    email: 'olivia.carter@stjude-health.org',
    phone: '+1 (312) 555-0142',
    avatar: '',
    status: 'Active Staff',
    hireDate: '2023-03-15'
  };

  // 2. Hospital Departments (>= 4 per facility)
  const departments = [
    // St. Jude (6)
    { id: 'dept-sj-1', facilityId: 'st-jude', name: 'General Medicine', location: 'Block A, Ground Floor (Wings 1–3)', hours: '08:00 AM – 08:00 PM', doctorCount: 8, services: ['Routine Consultations', 'Health Screening', 'Triage Assessment', 'Follow-up Care'] },
    { id: 'dept-sj-2', facilityId: 'st-jude', name: 'Cardiology', location: 'Block B, 2nd Floor (Cardiovascular Suite)', hours: '08:30 AM – 05:00 PM', doctorCount: 5, services: ['Specialist Consultations', 'ECG Review', 'Hypertension Clinic', 'Echocardiography'] },
    { id: 'dept-sj-3', facilityId: 'st-jude', name: 'Pediatrics', location: 'Block C, 1st Floor (Children’s Center)', hours: '08:00 AM – 06:00 PM', doctorCount: 6, services: ['Well-child Exams', 'Immunizations', 'Pediatric Acute Care', 'Developmental Screening'] },
    { id: 'dept-sj-4', facilityId: 'st-jude', name: 'Dermatology', location: 'Block A, 3rd Floor', hours: '09:00 AM – 04:30 PM', doctorCount: 4, services: ['Skin Consultations', 'Biopsy Procedures', 'Allergy Patch Testing'] },
    { id: 'dept-sj-5', facilityId: 'st-jude', name: 'Orthopedics', location: 'Block B, Ground Floor (Mobility Wing)', hours: '08:00 AM – 05:30 PM', doctorCount: 5, services: ['Bone & Joint Assessment', 'Casting & Splinting', 'Post-Op Follow-up', 'Spine Clinic'] },
    { id: 'dept-sj-6', facilityId: 'st-jude', name: 'Neurology', location: 'Block C, 3rd Floor (Neuroscience Wing)', hours: '09:00 AM – 05:00 PM', doctorCount: 4, services: ['Neurological Evaluations', 'Headache Clinic', 'EEG Review', 'Stroke Recovery'] },

    // Metro General (5)
    { id: 'dept-mg-1', facilityId: 'metro-gen', name: 'Emergency & Trauma', location: 'Trauma Building, Ground Floor', hours: '24 Hours / 7 Days', doctorCount: 9, services: ['Emergency Triage', 'Acute Resuscitation', 'Trauma Surgery Support', 'Chest Pain Evaluation'] },
    { id: 'dept-mg-2', facilityId: 'metro-gen', name: 'General Internal Medicine', location: 'Main Tower, 2nd Floor', hours: '07:30 AM – 08:00 PM', doctorCount: 7, services: ['Acute Inpatient Triage', 'Chronic Care Consults', 'Medical Clearance', 'Inpatient Follow-ups'] },
    { id: 'dept-mg-3', facilityId: 'metro-gen', name: 'Orthopedic Trauma Surgery', location: 'Surgical Pavilion, 1st Floor', hours: '08:00 AM – 06:00 PM', doctorCount: 5, services: ['Fracture Reduction', 'Joint Reconstruction', 'Trauma Stabilization', 'Post-Surgical Follow-up'] },
    { id: 'dept-mg-4', facilityId: 'metro-gen', name: 'Intensive Care Unit (ICU)', location: 'Critical Care Wing, 3rd Floor', hours: '24 Hours / 7 Days', doctorCount: 6, services: ['Critical Patient Monitoring', 'Multi-organ Support', 'Post-Op Intensive Recovery'] },
    { id: 'dept-mg-5', facilityId: 'metro-gen', name: 'Pulmonology & Respiratory Care', location: 'Main Tower, 4th Floor', hours: '08:30 AM – 05:30 PM', doctorCount: 4, services: ['Spirometry', 'Asthma & COPD Clinic', 'Bronchoscopy Prep', 'Oxygen Therapy'] },

    // Medora Highland Clinic (5)
    { id: 'dept-hl-1', facilityId: 'highland', name: 'Family Practice & Ambulatory Care', location: 'East Wing, 1st Floor', hours: '08:00 AM – 07:00 PM', doctorCount: 6, services: ['Comprehensive Family Care', 'Preventive Screenings', 'Adult Immunizations', 'Annual Physicals'] },
    { id: 'dept-hl-2', facilityId: 'highland', name: 'Obstetrics & Gynecology', location: 'Women’s Health Pavilion, Suite 10', hours: '08:30 AM – 05:00 PM', doctorCount: 5, services: ['Antenatal Care', 'Postnatal Checks', 'Gynecological Ultrasound', 'Family Planning'] },
    { id: 'dept-hl-3', facilityId: 'highland', name: 'Endocrinology & Diabetes Clinic', location: 'Specialty Wing, Suite 14', hours: '09:00 AM – 04:30 PM', doctorCount: 4, services: ['Diabetic Foot Exams', 'HbA1c Follow-ups', 'Thyroid Disorder Clinic', 'Insulin Regimen Review'] },
    { id: 'dept-hl-4', facilityId: 'highland', name: 'Ophthalmology & Vision Health', location: 'Eye Care Suite, 2nd Floor', hours: '08:30 AM – 04:00 PM', doctorCount: 4, services: ['Refraction & Vision Exams', 'Glaucoma Screening', 'Diabetic Retinopathy Screening', 'Cataract Pre-eval'] },
    { id: 'dept-hl-5', facilityId: 'highland', name: 'Physical Medicine & Rehabilitation', location: 'Wellness Wing, Ground Floor', hours: '08:00 AM – 06:00 PM', doctorCount: 5, services: ['Physiotherapy Sessions', 'Post-stroke Mobility Rehab', 'Ergonomic Assessments', 'Sports Injury Recovery'] }
  ];

  // 3. Doctors (>= 5 per facility, total >= 15)
  const doctors = [
    // St. Jude Doctors (5)
    {
      id: 'DOC-101',
      name: 'Dr. Sarah Bennett',
      specialty: 'Internal Medicine & Preventive Cardiology',
      department: 'General Medicine',
      facilityId: 'st-jude',
      hours: '08:30 AM – 04:30 PM',
      room: 'Consulting Room 102',
      slots: ['08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '12:00 PM', '01:30 PM', '02:00 PM', '03:00 PM', '03:30 PM'],
      bookedSlots: ['09:00 AM', '11:00 AM'],
      unavailableSlots: [{ time: '12:00 PM', reason: 'Midday Break' }, { time: '02:00 PM', reason: 'Inpatient Ward Rounds' }],
      blockedSlots: ['12:00 PM', '02:00 PM'],
      status: 'Available'
    },
    {
      id: 'DOC-102',
      name: 'Dr. Robert Chen',
      specialty: 'Cardiology & Interventional Care',
      department: 'Cardiology',
      facilityId: 'st-jude',
      hours: '09:00 AM – 05:00 PM',
      room: 'Cardio Suite 204',
      slots: ['09:00 AM', '09:30 AM', '10:15 AM', '11:00 AM', '11:30 AM', '01:00 PM', '01:30 PM', '02:15 PM', '03:00 PM', '04:00 PM'],
      bookedSlots: ['09:30 AM', '01:30 PM'],
      unavailableSlots: [{ time: '01:00 PM', reason: 'Cath Lab Review' }],
      blockedSlots: ['01:00 PM'],
      status: 'In Consultation'
    },
    {
      id: 'DOC-103',
      name: 'Dr. Amina Diallo',
      specialty: 'Pediatrics & Adolescent Medicine',
      department: 'Pediatrics',
      facilityId: 'st-jude',
      hours: '08:00 AM – 03:30 PM',
      room: 'Pediatrics Room 114',
      slots: ['08:00 AM', '08:30 AM', '09:15 AM', '10:00 AM', '10:30 AM', '11:30 AM', '01:00 PM', '02:00 PM', '02:30 PM'],
      bookedSlots: ['08:30 AM'],
      unavailableSlots: [{ time: '11:30 AM', reason: 'Immunization Clinic' }],
      blockedSlots: ['11:30 AM'],
      status: 'Available'
    },
    {
      id: 'DOC-104',
      name: 'Dr. Michael Taylor',
      specialty: 'Orthopedic Surgery & Joint Preservation',
      department: 'Orthopedics',
      facilityId: 'st-jude',
      hours: '08:30 AM – 04:00 PM',
      room: 'Ortho Wing 108',
      slots: ['09:00 AM', '10:00 AM', '11:15 AM', '01:00 PM', '02:00 PM', '03:00 PM', '03:30 PM'],
      bookedSlots: ['10:00 AM', '02:00 PM'],
      unavailableSlots: [{ time: '01:00 PM', reason: 'Surgical Theatre Session' }, { time: '03:30 PM', reason: 'Post-Op Rounds' }],
      blockedSlots: ['01:00 PM', '03:30 PM'],
      status: 'In Surgery'
    },
    {
      id: 'DOC-105',
      name: 'Dr. Emily Stone',
      specialty: 'Neurology & Cognitive Health',
      department: 'Neurology',
      facilityId: 'st-jude',
      hours: '09:30 AM – 05:00 PM',
      room: 'Neurology Suite 305',
      slots: ['09:30 AM', '10:00 AM', '11:00 AM', '12:30 PM', '01:30 PM', '02:30 PM', '03:30 PM', '04:00 PM'],
      bookedSlots: ['11:00 AM'],
      unavailableSlots: [{ time: '12:30 PM', reason: 'EEG Review Block' }],
      blockedSlots: ['12:30 PM'],
      status: 'Available'
    },

    // Metro General Doctors (5)
    {
      id: 'DOC-201',
      name: 'Dr. Julian Ramirez',
      specialty: 'Trauma & Emergency Medicine',
      department: 'Emergency & Trauma',
      facilityId: 'metro-gen',
      hours: '07:00 AM – 03:30 PM',
      room: 'Trauma Bay 1',
      slots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:30 AM', '01:00 PM', '02:30 PM'],
      bookedSlots: ['08:00 AM', '10:00 AM'],
      status: 'In Consultation'
    },
    {
      id: 'DOC-202',
      name: 'Dr. Evelyn Zhao',
      specialty: 'Critical Care & Pulmonology',
      department: 'Pulmonology & Respiratory Care',
      facilityId: 'metro-gen',
      hours: '08:30 AM – 04:30 PM',
      room: 'Consulting Bay 202',
      slots: ['09:00 AM', '10:00 AM', '11:15 AM', '01:30 PM', '03:00 PM'],
      bookedSlots: ['09:00 AM', '01:30 PM'],
      status: 'Available'
    },
    {
      id: 'DOC-203',
      name: 'Dr. Marcus Adeyemi',
      specialty: 'General Internal Medicine & Hospitalist',
      department: 'General Internal Medicine',
      facilityId: 'metro-gen',
      hours: '08:00 AM – 05:00 PM',
      room: 'Room 210',
      slots: ['08:30 AM', '09:30 AM', '10:45 AM', '01:15 PM', '02:45 PM', '04:00 PM'],
      bookedSlots: ['08:30 AM', '02:45 PM'],
      status: 'Available'
    },
    {
      id: 'DOC-204',
      name: 'Dr. Carlos Santana',
      specialty: 'Orthopedic Trauma & Fracture Care',
      department: 'Orthopedic Trauma Surgery',
      facilityId: 'metro-gen',
      hours: '08:30 AM – 04:00 PM',
      room: 'Surgical Suite 104',
      slots: ['09:00 AM', '10:30 AM', '11:45 AM', '02:00 PM', '03:30 PM'],
      bookedSlots: ['10:30 AM'],
      status: 'In Surgery'
    },
    {
      id: 'DOC-205',
      name: 'Dr. Beatrice Osei',
      specialty: 'Intensive Care & Resuscitation',
      department: 'Intensive Care Unit (ICU)',
      facilityId: 'metro-gen',
      hours: '09:00 AM – 05:30 PM',
      room: 'ICU Consult Office',
      slots: ['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM'],
      bookedSlots: ['11:30 AM'],
      status: 'Available'
    },

    // Highland Clinic Doctors (5)
    {
      id: 'DOC-301',
      name: 'Dr. Nathan Ross',
      specialty: 'Obstetrics & Gynecology',
      department: 'Obstetrics & Gynecology',
      facilityId: 'highland',
      hours: '09:00 AM – 04:00 PM',
      room: 'Women’s Suite 12',
      slots: ['09:30 AM', '10:30 AM', '11:45 AM', '02:00 PM', '03:15 PM'],
      bookedSlots: ['10:30 AM'],
      status: 'Available'
    },
    {
      id: 'DOC-302',
      name: 'Dr. Hannah Lindqvist',
      specialty: 'Family Medicine & Preventive Health',
      department: 'Family Practice & Ambulatory Care',
      facilityId: 'highland',
      hours: '08:00 AM – 04:30 PM',
      room: 'Consulting Room 3',
      slots: ['08:30 AM', '09:30 AM', '10:45 AM', '01:00 PM', '02:15 PM', '03:45 PM'],
      bookedSlots: ['08:30 AM', '01:00 PM'],
      status: 'In Consultation'
    },
    {
      id: 'DOC-303',
      name: 'Dr. Kwame Boateng',
      specialty: 'Endocrinology & Diabetic Metabolic Health',
      department: 'Endocrinology & Diabetes Clinic',
      facilityId: 'highland',
      hours: '08:30 AM – 05:00 PM',
      room: 'Suite 14B',
      slots: ['09:00 AM', '10:00 AM', '11:15 AM', '01:30 PM', '03:00 PM'],
      bookedSlots: ['09:00 AM', '03:00 PM'],
      status: 'Available'
    },
    {
      id: 'DOC-304',
      name: 'Dr. Priya Sharma',
      specialty: 'Ophthalmology & Retinal Screening',
      department: 'Ophthalmology & Vision Health',
      facilityId: 'highland',
      hours: '09:00 AM – 04:30 PM',
      room: 'Eye Center 2A',
      slots: ['09:15 AM', '10:15 AM', '11:30 AM', '02:00 PM', '03:30 PM'],
      bookedSlots: ['10:15 AM'],
      status: 'Available'
    },
    {
      id: 'DOC-305',
      name: 'Dr. Lucas Morales',
      specialty: 'Physical Medicine & Sports Rehabilitation',
      department: 'Physical Medicine & Rehabilitation',
      facilityId: 'highland',
      hours: '08:00 AM – 03:30 PM',
      room: 'Mobility Rehab Studio',
      slots: ['08:30 AM', '09:45 AM', '11:00 AM', '01:15 PM', '02:30 PM'],
      bookedSlots: ['08:30 AM'],
      status: 'Available'
    }
  ];

  // 4. Patients (>= 8 per facility, total >= 24)
  const patients = [
    // St. Jude Patients
    {
      id: 'P-10294',
      name: 'Marcus Vance',
      mrn: 'MRN-10294',
      hospitalPatientId: 'ST-10294',
      medoraId: 'MED-PAT-001',
      healthId: 'MID-GH-829410',
      dob: '1968-04-12',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 58,
      ageValue: 58,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '+1 (312) 555-2194',
      email: 'marcus.vance@example.com',
      address: '428 Elmwood Ave, Chicago, IL 60611',
      emergencyContact: { name: 'Eleanor Vance', relationship: 'Spouse', phone: '+1 (312) 555-2195' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-718294012-3',
      insurance: { provider: 'Nationwide Health Blue', policyNumber: 'NHB-8492019', expiry: '2027-08-31' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${past7Days} 09:15 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'Hypertension Care Program',
      otherFacilityAssociations: [{ facilityName: 'Mercy General Hospital', facilityPatientId: 'MG-20451' }]
    },
    {
      id: 'P-10382',
      name: 'Elena Rostova',
      mrn: 'MRN-10382',
      hospitalPatientId: 'ST-10382',
      medoraId: 'MED-PAT-002',
      healthId: 'MID-GH-492819',
      dob: '1992-09-23',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 34,
      ageValue: 34,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+1 (312) 555-4819',
      email: 'elena.rostova@example.com',
      address: '915 N Michigan Ave, Apt 14B, Chicago, IL 60611',
      emergencyContact: { name: 'Dmitri Rostov', relationship: 'Brother', phone: '+1 (312) 555-4820' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-920184719-1',
      insurance: { provider: 'Metropolitan Life Health', policyNumber: 'MLH-3918204', expiry: '2026-12-31' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${past7Days} 10:45 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'A Positive (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-10419',
      name: 'David Kim',
      mrn: 'MRN-10419',
      hospitalPatientId: 'ST-10419',
      medoraId: 'MED-PAT-003',
      healthId: 'MID-GH-109283',
      dob: '1984-11-03',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 42,
      ageValue: 42,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '+1 (312) 555-9182',
      email: 'david.kim@example.com',
      address: '1420 Lake Shore Dr, Chicago, IL 60610',
      emergencyContact: { name: 'Grace Kim', relationship: 'Spouse', phone: '+1 (312) 555-9183' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-109283741-9',
      insurance: { provider: 'Global Health Alliance', policyNumber: 'GHA-9482014', expiry: '2027-01-15' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${past3Days} 11:20 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'B Positive (Administrative)',
      enrolledProgram: 'Hypertension Care Program'
    },
    {
      id: 'P-10550',
      name: 'Amara Okafor',
      mrn: 'MRN-10550',
      hospitalPatientId: 'ST-10550',
      medoraId: 'MED-PAT-004',
      healthId: 'MID-GH-938201',
      dob: '1997-02-18',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 29,
      ageValue: 29,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+1 (312) 555-3819',
      email: 'amara.okafor@example.com',
      address: '550 W Fullerton Pkwy, Chicago, IL 60614',
      emergencyContact: { name: 'Chinedu Okafor', relationship: 'Father', phone: '+1 (312) 555-3820' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-382910482-0',
      insurance: { provider: 'Self-Pay (Uninsured Front Desk Account)', policyNumber: 'SELF-10550', expiry: '2028-12-31' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${yesterday} 08:30 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-10602',
      name: 'Ethan Brooks',
      mrn: 'MRN-10602',
      hospitalPatientId: 'ST-10602',
      medoraId: 'MED-PAT-005',
      healthId: 'MID-GH-582910',
      dob: '1959-07-30',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 67,
      ageValue: 67,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '+1 (312) 555-7482',
      email: 'ethan.brooks@example.com',
      address: '710 N Dearborn St, Chicago, IL 60654',
      emergencyContact: { name: 'Sarah Brooks', relationship: 'Spouse', phone: '+1 (312) 555-7483' },
      regType: 'Emergency Intake',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-582910481-4',
      insurance: { provider: 'Medicare Advantage Plus', policyNumber: 'MED-1049283', expiry: '2026-11-30' },
      consentStatus: 'Pending Acceptance',
      consentSigned: false,
      facilityId: 'st-jude',
      regDate: `${today} 07:45 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'A Negative (Administrative)',
      enrolledProgram: 'Geriatric Active Living'
    },
    {
      id: 'P-10711',
      name: 'Olivia Wilson',
      mrn: 'MRN-10711',
      hospitalPatientId: 'ST-10711',
      medoraId: 'MED-PAT-006',
      healthId: 'MID-GH-738291',
      dob: '2007-06-15',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 19,
      ageValue: 19,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+1 (312) 555-6391',
      email: 'olivia.wilson@example.com',
      address: '220 E Delaware Pl, Chicago, IL 60611',
      emergencyContact: { name: 'Patricia Wilson', relationship: 'Mother', phone: '+1 (312) 555-6392' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-738291039-5',
      insurance: { provider: 'Aetna Health Care', policyNumber: 'AET-4920192', expiry: '2027-05-20' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${today} 08:10 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-10822',
      name: 'Samuel Mensah',
      mrn: 'MRN-10822',
      hospitalPatientId: 'ST-10822',
      medoraId: 'MED-PAT-007',
      healthId: 'MID-GH-492018',
      dob: '1974-03-22',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 52,
      ageValue: 52,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '+233 24 555 0182 / +1 (312) 555-0182',
      email: 'samuel.mensah@example.com',
      address: '14 Independence Ave, Accra / Chicago Suites',
      emergencyContact: { name: 'Abena Mensah', relationship: 'Spouse', phone: '+233 24 555 0183' },
      regType: 'Walk-in Fast Track',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-492018291-7',
      insurance: { provider: 'National Health Insurance Scheme (NHIS)', policyNumber: 'NHIS-0918231', expiry: '2027-04-14' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${today} 08:25 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'B Positive (Administrative)',
      enrolledProgram: 'Diabetes Type 2 Management'
    },
    {
      id: 'P-10933',
      name: 'Grace Owusu',
      mrn: 'MRN-10933',
      hospitalPatientId: 'ST-10933',
      medoraId: 'MED-PAT-008',
      healthId: 'MID-GH-681920',
      dob: '1988-10-09',
      dobVerified: true,
      ageInputMode: 'dob',
      age: 38,
      ageValue: 38,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+233 20 555 4920 / +1 (312) 555-4920',
      email: 'grace.owusu@example.com',
      address: '28 Cantonments Rd, Accra / Gold Coast Plaza',
      emergencyContact: { name: 'Kwame Owusu', relationship: 'Brother', phone: '+233 20 555 4921' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-681920491-2',
      insurance: { provider: 'Acacia Health Insurance', policyNumber: 'ACA-8192041', expiry: '2027-09-30' },
      consentStatus: 'Verified',
      consentSigned: true,
      facilityId: 'st-jude',
      regDate: `${today} 08:45 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'Hypertension Care Program'
    },
    {
      id: 'P-10945',
      name: 'Yaa Boateng',
      mrn: 'MRN-10945',
      hospitalPatientId: 'ST-10945',
      medoraId: 'MED-PAT-013',
      healthId: 'MID-GH-771042',
      dob: null,
      dobVerified: false,
      ageInputMode: 'estimated',
      age: 64,
      ageValue: 64,
      ageUnit: 'Years',
      ageDisplay: '64 Years (Estimated Age)',
      gender: 'Female',
      phone: '+233 24 555 7710',
      email: 'N/A',
      address: '42 Osu Oxford St, Accra',
      emergencyContact: { name: 'Kofi Boateng', relationship: 'Son', phone: '+233 24 555 7711' },
      regType: 'Standard',
      identityStatus: 'Pending Verification',
      ghanaCardId: 'Pending Verification',
      insurance: { provider: 'National Health Insurance Scheme (NHIS)', policyNumber: 'NHIS-449012', expiry: '2027-06-30' },
      consentStatus: 'Pending Acceptance',
      consentSigned: false,
      facilityId: 'st-jude',
      regDate: `${yesterday} 02:15 PM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'Administrative Masked',
      enrolledProgram: 'None'
    },
    {
      id: 'P-TEMP-001',
      name: 'Unknown Emergency Patient',
      mrn: 'TEMP-2026-001',
      hospitalPatientId: 'TEMP-2026-001',
      tempPatientId: 'TEMP-2026-001',
      isTemporary: true,
      medoraId: null,
      healthId: 'PENDING-VERIFICATION',
      dob: null,
      dobVerified: false,
      ageInputMode: 'estimated',
      age: 36,
      ageValue: 36,
      ageUnit: 'Years',
      ageDisplay: '~36 Years (Estimated)',
      gender: 'Male',
      phone: 'Not Available',
      email: '',
      address: 'Not Available (Emergency Arrival)',
      arrivalDateTime: `${today} 07:15 AM`,
      emergencyReason: 'Road traffic accident — unconscious arrival via ambulance',
      guardian: { name: '', relationship: '', phone: '' },
      emergencyContact: { name: 'Not Available', relationship: 'Unknown', phone: 'Not Available' },
      emergencyNotes: 'Brought in by National Ambulance Service without identification documents.',
      regType: 'Emergency Temporary',
      identityStatus: 'Pending Verification',
      ghanaCardId: 'Not Provided',
      insurance: { provider: 'Emergency Provisional', policyNumber: 'EMERG-TEMP-001', expiry: 'N/A' },
      consentStatus: 'Emergency Care — Pending Consent',
      consentSigned: false,
      facilityId: 'st-jude',
      regDate: `${today} 07:15 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'Pending Determination',
      enrolledProgram: 'None'
    },
    {
      id: 'P-TEMP-002',
      name: 'Unknown Emergency Patient',
      mrn: 'TEMP-2026-002',
      hospitalPatientId: 'TEMP-2026-002',
      tempPatientId: 'TEMP-2026-002',
      isTemporary: true,
      medoraId: null,
      healthId: 'PENDING-VERIFICATION',
      dob: null,
      dobVerified: false,
      ageInputMode: 'estimated',
      age: 54,
      ageValue: 54,
      ageUnit: 'Years',
      ageDisplay: '~54 Years (Estimated)',
      gender: 'Female',
      phone: 'Not Available',
      email: '',
      address: 'Not Available (Emergency Arrival)',
      arrivalDateTime: `${today} 08:55 AM`,
      emergencyReason: 'Acute chest pain and shortness of breath — walk-in collapse',
      guardian: { name: '', relationship: '', phone: '' },
      emergencyContact: { name: 'Not Available', relationship: 'Unknown', phone: 'Not Available' },
      emergencyNotes: 'Patient stabilized in emergency intake bay; family not yet reachable.',
      regType: 'Emergency Temporary',
      identityStatus: 'Pending Verification',
      ghanaCardId: 'Not Provided',
      insurance: { provider: 'Emergency Provisional', policyNumber: 'EMERG-TEMP-002', expiry: 'N/A' },
      consentStatus: 'Emergency Care — Pending Consent',
      consentSigned: false,
      facilityId: 'st-jude',
      regDate: `${today} 08:55 AM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'Pending Determination',
      enrolledProgram: 'None'
    },
    {
      id: 'P-TEMP-003',
      name: 'Kwesi (Partial Name)',
      mrn: 'TEMP-2026-003',
      hospitalPatientId: 'TEMP-2026-003',
      tempPatientId: 'TEMP-2026-003',
      isTemporary: true,
      medoraId: null,
      healthId: 'PENDING-VERIFICATION',
      dob: null,
      dobVerified: false,
      ageInputMode: 'estimated',
      age: 8,
      ageValue: 8,
      ageUnit: 'Years',
      ageDisplay: '~8 Years (Estimated)',
      gender: 'Male',
      phone: 'Not Available',
      email: '',
      address: 'Not Available',
      arrivalDateTime: `${yesterday} 04:10 PM`,
      emergencyReason: 'Suspected forearm fracture following playground fall',
      guardian: { name: 'School Nurse Beatrice', relationship: 'Accompanying Adult', phone: '+233 24 555 8821' },
      emergencyContact: { name: 'School Nurse Beatrice', relationship: 'Accompanying Adult', phone: '+233 24 555 8821' },
      emergencyNotes: 'Parents contacted by school administration; full identity & Ghana Card pending.',
      regType: 'Emergency Temporary',
      identityStatus: 'Pending Verification',
      ghanaCardId: 'Not Provided',
      insurance: { provider: 'Emergency Provisional', policyNumber: 'EMERG-TEMP-003', expiry: 'N/A' },
      consentStatus: 'Emergency Care — Pending Consent',
      consentSigned: false,
      facilityId: 'st-jude',
      regDate: `${yesterday} 04:10 PM`,
      registeredBy: 'Olivia Carter (REC-014)',
      bloodGroupAdminAuthorized: 'Pending Determination',
      enrolledProgram: 'None'
    },

    // Metro General Patients (8)
    {
      id: 'P-20101',
      name: 'Daniel Thompson',
      mrn: 'MRN-20101',
      healthId: 'MID-GH-301928',
      dob: '1981-05-14',
      age: 45,
      gender: 'Male',
      phone: '+1 (312) 555-3019',
      email: 'daniel.thompson@example.com',
      address: '1120 N LaSalle St, Chicago, IL 60610',
      emergencyContact: { name: 'Claire Thompson', relationship: 'Spouse', phone: '+1 (312) 555-3020' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-301928471-8',
      insurance: { provider: 'Blue Cross Community Care', policyNumber: 'BCC-4910283', expiry: '2027-03-31' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${past7Days} 08:30 AM`,
      bloodGroupAdminAuthorized: 'A Positive (Administrative)',
      enrolledProgram: 'Hypertension Care Program'
    },
    {
      id: 'P-20102',
      name: 'Sophia Mitchell',
      mrn: 'MRN-20102',
      healthId: 'MID-GH-491029',
      dob: '1965-08-19',
      age: 61,
      gender: 'Female',
      phone: '+1 (312) 555-4910',
      email: 'sophia.mitchell@example.com',
      address: '840 N Lake Shore Dr, Chicago, IL 60611',
      emergencyContact: { name: 'Arthur Mitchell', relationship: 'Spouse', phone: '+1 (312) 555-4911' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-491029381-0',
      insurance: { provider: 'Humana Gold Plus', policyNumber: 'HUM-8192039', expiry: '2027-06-30' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${past3Days} 09:15 AM`,
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'Geriatric Active Living'
    },
    {
      id: 'P-20103',
      name: 'James Anderson',
      mrn: 'MRN-20103',
      healthId: 'MID-GH-581920',
      dob: '1987-12-04',
      age: 39,
      gender: 'Male',
      phone: '+1 (312) 555-5819',
      email: 'james.anderson@example.com',
      address: '1600 N Sedgwick St, Chicago, IL 60614',
      emergencyContact: { name: 'Laura Anderson', relationship: 'Sister', phone: '+1 (312) 555-5820' },
      regType: 'Emergency Intake',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-581920391-4',
      insurance: { provider: 'UnitedHealthcare Choice Plus', policyNumber: 'UHC-2910394', expiry: '2027-11-15' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${yesterday} 10:20 AM`,
      bloodGroupAdminAuthorized: 'B Negative (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-20104',
      name: 'Emma Williams',
      mrn: 'MRN-20104',
      healthId: 'MID-GH-719204',
      dob: '1999-04-28',
      age: 27,
      gender: 'Female',
      phone: '+1 (312) 555-7192',
      email: 'emma.williams@example.com',
      address: '2100 N Lincoln Ave, Chicago, IL 60614',
      emergencyContact: { name: 'Robert Williams', relationship: 'Father', phone: '+1 (312) 555-7193' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-719204819-6',
      insurance: { provider: 'Cigna HealthSpring', policyNumber: 'CIG-9182049', expiry: '2027-02-28' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${yesterday} 02:40 PM`,
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-20105',
      name: 'Kofi Mensah-Bonsu',
      mrn: 'MRN-20105',
      healthId: 'MID-GH-829104',
      dob: '1976-06-11',
      age: 50,
      gender: 'Male',
      phone: '+1 (312) 555-8291',
      email: 'kofi.mensahbonsu@example.com',
      address: '600 W Diversey Pkwy, Chicago, IL 60614',
      emergencyContact: { name: 'Akua Mensah-Bonsu', relationship: 'Spouse', phone: '+1 (312) 555-8292' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-829104719-3',
      insurance: { provider: 'Premier Care Health', policyNumber: 'PCH-4910294', expiry: '2027-10-31' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${today} 08:00 AM`,
      bloodGroupAdminAuthorized: 'AB Positive (Administrative)',
      enrolledProgram: 'Diabetes Type 2 Management'
    },
    {
      id: 'P-20106',
      name: 'Rachel Green',
      mrn: 'MRN-20106',
      healthId: 'MID-GH-918203',
      dob: '1993-01-17',
      age: 33,
      gender: 'Female',
      phone: '+1 (312) 555-9182',
      email: 'rachel.green@example.com',
      address: '450 W Belden Ave, Chicago, IL 60614',
      emergencyContact: { name: 'Monica Geller', relationship: 'Friend', phone: '+1 (312) 555-9183' },
      regType: 'Standard',
      identityStatus: 'Pending Verification',
      ghanaCardId: 'Pending Verification',
      insurance: { provider: 'Aetna Select', policyNumber: 'AET-8192031', expiry: '2027-07-31' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${today} 08:30 AM`,
      bloodGroupAdminAuthorized: 'A Positive (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-20107',
      name: 'Tariq Al-Mansoor',
      mrn: 'MRN-20107',
      healthId: 'MID-GH-109384',
      dob: '1978-09-05',
      age: 48,
      gender: 'Male',
      phone: '+1 (312) 555-1093',
      email: 'tariq.mansoor@example.com',
      address: '1800 N Halsted St, Chicago, IL 60614',
      emergencyContact: { name: 'Layla Al-Mansoor', relationship: 'Spouse', phone: '+1 (312) 555-1094' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-109384719-2',
      insurance: { provider: 'Self-Pay (Cashier Clearance)', policyNumber: 'SELF-20107', expiry: '2028-12-31' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${today} 09:00 AM`,
      bloodGroupAdminAuthorized: 'O Negative (Administrative)',
      enrolledProgram: 'Hypertension Care Program'
    },
    {
      id: 'P-20108',
      name: 'Chloe Bennett',
      mrn: 'MRN-20108',
      healthId: 'MID-GH-294019',
      dob: '2004-10-12',
      age: 22,
      gender: 'Female',
      phone: '+1 (312) 555-2940',
      email: 'chloe.bennett@example.com',
      address: '2200 N Clark St, Chicago, IL 60614',
      emergencyContact: { name: 'Linda Bennett', relationship: 'Mother', phone: '+1 (312) 555-2941' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-294019482-9',
      insurance: { provider: 'Blue Cross Blue Shield Illinois', policyNumber: 'BCBS-9182041', expiry: '2027-12-31' },
      consentStatus: 'Verified',
      facilityId: 'metro-gen',
      regDate: `${today} 09:20 AM`,
      bloodGroupAdminAuthorized: 'B Positive (Administrative)',
      enrolledProgram: 'Asthma & Respiratory Support'
    },

    // Highland Clinic Patients (8)
    {
      id: 'P-30101',
      name: 'Isaac Quaye',
      mrn: 'MRN-30101',
      healthId: 'MID-GH-601928',
      dob: '1963-03-10',
      age: 63,
      gender: 'Male',
      phone: '+1 (847) 555-6019',
      email: 'isaac.quaye@example.com',
      address: '410 Sherman Ave, Evanston, IL 60201',
      emergencyContact: { name: 'Victoria Quaye', relationship: 'Spouse', phone: '+1 (847) 555-6020' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-601928471-5',
      insurance: { provider: 'NorthShore Health Direct', policyNumber: 'NSH-4019284', expiry: '2027-04-30' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${past7Days} 08:45 AM`,
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'Diabetes Type 2 Management'
    },
    {
      id: 'P-30102',
      name: 'Abena Appiah',
      mrn: 'MRN-30102',
      healthId: 'MID-GH-718293',
      dob: '1995-07-25',
      age: 31,
      gender: 'Female',
      phone: '+1 (847) 555-7182',
      email: 'abena.appiah@example.com',
      address: '612 Davis St, Evanston, IL 60201',
      emergencyContact: { name: 'Kojo Appiah', relationship: 'Spouse', phone: '+1 (847) 555-7183' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-718293019-3',
      insurance: { provider: 'Apex Mutual Medical', policyNumber: 'AMM-9182041', expiry: '2027-08-31' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${past3Days} 10:15 AM`,
      bloodGroupAdminAuthorized: 'A Positive (Administrative)',
      enrolledProgram: 'Maternal & Infant Wellness'
    },
    {
      id: 'P-30103',
      name: 'Liam O\'Connor',
      mrn: 'MRN-30103',
      healthId: 'MID-GH-829304',
      dob: '1982-01-30',
      age: 44,
      gender: 'Male',
      phone: '+1 (847) 555-8293',
      email: 'liam.oconnor@example.com',
      address: '1500 Chicago Ave, Evanston, IL 60201',
      emergencyContact: { name: 'Brigid O\'Connor', relationship: 'Sister', phone: '+1 (847) 555-8294' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-829304719-8',
      insurance: { provider: 'UnitedHealthcare Community', policyNumber: 'UHC-8492018', expiry: '2027-05-15' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${yesterday} 09:00 AM`,
      bloodGroupAdminAuthorized: 'O Negative (Administrative)',
      enrolledProgram: 'Hypertension Care Program'
    },
    {
      id: 'P-30104',
      name: 'Maya Patel',
      mrn: 'MRN-30104',
      healthId: 'MID-GH-930415',
      dob: '1998-11-14',
      age: 28,
      gender: 'Female',
      phone: '+1 (847) 555-9304',
      email: 'maya.patel@example.com',
      address: '820 Foster St, Evanston, IL 60201',
      emergencyContact: { name: 'Aarav Patel', relationship: 'Brother', phone: '+1 (847) 555-9305' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-930415829-1',
      insurance: { provider: 'Blue Precision HMO', policyNumber: 'BPH-9102834', expiry: '2027-10-31' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${yesterday} 01:20 PM`,
      bloodGroupAdminAuthorized: 'B Positive (Administrative)',
      enrolledProgram: 'None'
    },
    {
      id: 'P-30105',
      name: 'Joshua Davies',
      mrn: 'MRN-30105',
      healthId: 'MID-GH-140293',
      dob: '1971-06-08',
      age: 55,
      gender: 'Male',
      phone: '+1 (847) 555-1402',
      email: 'joshua.davies@example.com',
      address: '1010 Noyes St, Evanston, IL 60201',
      emergencyContact: { name: 'Karen Davies', relationship: 'Spouse', phone: '+1 (847) 555-1403' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-140293847-6',
      insurance: { provider: 'Self-Pay (Front Desk Plan)', policyNumber: 'SELF-30105', expiry: '2028-12-31' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${today} 08:15 AM`,
      bloodGroupAdminAuthorized: 'A Negative (Administrative)',
      enrolledProgram: 'Diabetes Type 2 Management'
    },
    {
      id: 'P-30106',
      name: 'Fatimah Zahra',
      mrn: 'MRN-30106',
      healthId: 'MID-GH-251029',
      dob: '1990-04-16',
      age: 36,
      gender: 'Female',
      phone: '+1 (847) 555-2510',
      email: 'fatimah.zahra@example.com',
      address: '1240 Central St, Evanston, IL 60201',
      emergencyContact: { name: 'Ibrahim Zahra', relationship: 'Spouse', phone: '+1 (847) 555-2511' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-251029384-2',
      insurance: { provider: 'Acacia Health Care', policyNumber: 'ACA-3910294', expiry: '2027-09-15' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${today} 08:40 AM`,
      bloodGroupAdminAuthorized: 'O Positive (Administrative)',
      enrolledProgram: 'Maternal & Infant Wellness'
    },
    {
      id: 'P-30107',
      name: 'Benjamin Hayes',
      mrn: 'MRN-30107',
      healthId: 'MID-GH-362019',
      dob: '1956-02-20',
      age: 70,
      gender: 'Male',
      phone: '+1 (847) 555-3620',
      email: 'benjamin.hayes@example.com',
      address: '2000 Ridge Ave, Evanston, IL 60201',
      emergencyContact: { name: 'Evelyn Hayes', relationship: 'Daughter', phone: '+1 (847) 555-3621' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-362019485-7',
      insurance: { provider: 'Medicare Advantage Total', policyNumber: 'MED-7192038', expiry: '2027-01-31' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${today} 09:10 AM`,
      bloodGroupAdminAuthorized: 'B Positive (Administrative)',
      enrolledProgram: 'Geriatric Active Living'
    },
    {
      id: 'P-30108',
      name: 'Selina Arthur',
      mrn: 'MRN-30108',
      healthId: 'MID-GH-473120',
      dob: '1985-09-12',
      age: 41,
      gender: 'Female',
      phone: '+1 (847) 555-4731',
      email: 'selina.arthur@example.com',
      address: '905 Main St, Evanston, IL 60201',
      emergencyContact: { name: 'George Arthur', relationship: 'Spouse', phone: '+1 (847) 555-4732' },
      regType: 'Standard',
      identityStatus: 'Verified',
      ghanaCardId: 'GHA-473120938-4',
      insurance: { provider: 'Aetna Signature Health', policyNumber: 'AET-2910392', expiry: '2027-06-30' },
      consentStatus: 'Verified',
      facilityId: 'highland',
      regDate: `${today} 09:30 AM`,
      bloodGroupAdminAuthorized: 'A Positive (Administrative)',
      enrolledProgram: 'None'
    }
  ];

  // 5. Appointments (Today, Upcoming, and Historical records per facility)
  // Consultation types: In-person Consultation, Teleconsultation, Care Program Appointment, Follow-up Appointment
  // Statuses: Scheduled, Confirmed, Checked-in, In Consultation, Consultation Finished, Completed, Cancelled, Rescheduled, Missed
  const appointments = [
    // St. Jude — Today's Appointments (5 active + 2 completed visits)
    { id: 'APT-101', encounterId: 'ENC-2026-101', facilityId: 'st-jude', date: today, time: '09:00 AM', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', department: 'General Medicine', type: 'In-person Consultation', status: 'Checked-in', checkinTime: '08:50 AM', linkedInvoiceId: 'INV-102', billingStatus: 'Paid', notes: 'Routine cardiovascular follow-up.' },
    { id: 'APT-102', encounterId: 'ENC-2026-102', facilityId: 'st-jude', date: today, time: '09:30 AM', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', department: 'Cardiology', type: 'In-person Consultation', status: 'In Consultation', checkinTime: '09:20 AM', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Hypertension & atrial fibrillation review — doctor recommended inpatient admission ADR-2026-101.' },
    { id: 'APT-103', encounterId: 'ENC-2026-103', facilityId: 'st-jude', date: today, time: '10:00 AM', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', doctorId: 'DOC-104', doctorName: 'Dr. Michael Taylor', department: 'Orthopedics', type: 'Follow-up Appointment', status: 'Consultation Finished', checkinTime: '09:45 AM', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Post-op knee assessment.' },
    { id: 'APT-104', encounterId: 'ENC-2026-104', facilityId: 'st-jude', date: today, time: '11:00 AM', patientId: 'P-10550', patientName: 'Amara Okafor', mrn: 'MRN-10550', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', department: 'General Medicine', type: 'In-person Consultation', status: 'Confirmed', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Follow-up on laboratory panel.' },
    { id: 'APT-105', encounterId: 'ENC-2026-105', facilityId: 'st-jude', date: today, time: '01:30 PM', patientId: 'P-10711', patientName: 'Olivia Wilson', mrn: 'MRN-10711', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', department: 'Cardiology', type: 'Teleconsultation', status: 'Scheduled', linkedInvoiceId: 'INV-104', billingStatus: 'Paid', notes: 'Virtual tele-cardiology review.' },
    { id: 'APT-114', encounterId: 'ENC-2026-114', facilityId: 'st-jude', date: today, time: '08:00 AM', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', doctorId: 'DOC-103', doctorName: 'Dr. Amina Diallo', department: 'Pediatrics', type: 'In-person Consultation', status: 'Completed Visit', checkinTime: '07:55 AM', checkoutTime: '08:45 AM', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Morning pediatric well-check finalized.' },
    { id: 'APT-115', encounterId: 'ENC-2026-115', facilityId: 'st-jude', date: today, time: '08:30 AM', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', department: 'General Medicine', type: 'In-person Consultation', status: 'Completed Visit', checkinTime: '08:15 AM', checkoutTime: '09:10 AM', linkedInvoiceId: 'INV-101', billingStatus: 'Paid', notes: 'Routine intake and vitals clearance.' },

    // St. Jude — Upcoming Appointments (4)
    { id: 'APT-108', encounterId: 'ENC-2026-108', facilityId: 'st-jude', date: tomorrow, time: '10:00 AM', patientId: 'P-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933', doctorId: 'DOC-104', doctorName: 'Dr. Michael Taylor', department: 'Orthopedics', type: 'In-person Consultation', status: 'Scheduled', linkedInvoiceId: 'INV-103', billingStatus: 'Unpaid', notes: 'Spinal physiotherapy progress evaluation.' },
    { id: 'APT-109', encounterId: 'ENC-2026-109', facilityId: 'st-jude', date: next2Days, time: '11:30 AM', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', doctorId: 'DOC-103', doctorName: 'Dr. Amina Diallo', department: 'Pediatrics', type: 'Care Program Appointment', status: 'Scheduled', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Pediatric developmental milestone review.' },
    { id: 'APT-110', encounterId: 'ENC-2026-110', facilityId: 'st-jude', date: next3Days, time: '02:00 PM', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', department: 'General Medicine', type: 'Teleconsultation', status: 'Confirmed', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Telehealth glycemic control review.' },
    { id: 'APT-111', encounterId: 'ENC-2026-111', facilityId: 'st-jude', date: next5Days, time: '09:30 AM', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', department: 'Cardiology', type: 'In-person Consultation', status: 'Scheduled', linkedInvoiceId: null, billingStatus: 'Pending', notes: 'Post-treatment ECG review.' },

    // St. Jude — Appointment History (4)
    { id: 'APT-106', facilityId: 'st-jude', date: yesterday, time: '08:30 AM', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', doctorId: 'DOC-103', doctorName: 'Dr. Amina Diallo', department: 'Pediatrics', type: 'In-person Consultation', status: 'Cancelled', notes: 'Cancelled by patient due to transport delay.' },
    { id: 'APT-107', facilityId: 'st-jude', date: past2Days, time: '09:15 AM', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', department: 'General Medicine', type: 'In-person Consultation', status: 'Completed', notes: 'Consultation completed; prescriptions dispensed.' },
    { id: 'APT-112', facilityId: 'st-jude', date: past3Days, time: '02:30 PM', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', doctorId: 'DOC-104', doctorName: 'Dr. Michael Taylor', department: 'Orthopedics', type: 'Follow-up Appointment', status: 'Rescheduled', notes: 'Rescheduled to today per patient request.' },
    { id: 'APT-113', facilityId: 'st-jude', date: past7Days, time: '11:00 AM', patientId: 'P-10550', patientName: 'Amara Okafor', mrn: 'MRN-10550', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', department: 'General Medicine', type: 'In-person Consultation', status: 'Missed', notes: 'Patient did not arrive; no cancellation notification.' },

    // Metro General — Today's Appointments (5 active + 2 completed visits)
    { id: 'APT-201', facilityId: 'metro-gen', date: today, time: '08:00 AM', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', department: 'Emergency & Trauma', type: 'In-person Consultation', status: 'Checked-in', checkinTime: '07:50 AM', notes: 'Trauma post-reduction clearance.' },
    { id: 'APT-202', facilityId: 'metro-gen', date: today, time: '08:30 AM', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', department: 'General Internal Medicine', type: 'Care Program Appointment', status: 'Consultation Finished', checkinTime: '08:20 AM', notes: 'Geriatric program functional assessment.' },
    { id: 'APT-203', facilityId: 'metro-gen', date: today, time: '09:00 AM', patientId: 'P-20103', patientName: 'James Anderson', mrn: 'MRN-20103', doctorId: 'DOC-202', doctorName: 'Dr. Evelyn Zhao', department: 'Pulmonology & Respiratory Care', type: 'In-person Consultation', status: 'In Consultation', checkinTime: '08:45 AM', notes: 'Post-acute respiratory review.' },
    { id: 'APT-204', facilityId: 'metro-gen', date: today, time: '10:00 AM', patientId: 'P-20104', patientName: 'Emma Williams', mrn: 'MRN-20104', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', department: 'Emergency & Trauma', type: 'Follow-up Appointment', status: 'Confirmed', notes: 'Suture line check and dressing renewal.' },
    { id: 'APT-205', facilityId: 'metro-gen', date: today, time: '10:30 AM', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', mrn: 'MRN-20105', doctorId: 'DOC-204', doctorName: 'Dr. Carlos Santana', department: 'Orthopedic Trauma Surgery', type: 'In-person Consultation', status: 'Scheduled', notes: 'Orthopedic fracture healing evaluation.' },
    { id: 'APT-214', facilityId: 'metro-gen', date: today, time: '07:30 AM', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', doctorId: 'DOC-202', doctorName: 'Dr. Evelyn Zhao', department: 'Pulmonology & Respiratory Care', type: 'In-person Consultation', status: 'Completed Visit', checkinTime: '07:25 AM', checkoutTime: '08:15 AM', notes: 'Early morning spirometry evaluation finalized.' },
    { id: 'APT-215', facilityId: 'metro-gen', date: today, time: '08:15 AM', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', department: 'General Internal Medicine', type: 'In-person Consultation', status: 'Completed Visit', checkinTime: '08:05 AM', checkoutTime: '08:55 AM', notes: 'Medical clearance physical visit concluded.' },

    // Metro General — Upcoming Appointments (4)
    { id: 'APT-206', facilityId: 'metro-gen', date: tomorrow, time: '01:30 PM', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', doctorId: 'DOC-202', doctorName: 'Dr. Evelyn Zhao', department: 'Pulmonology & Respiratory Care', type: 'Teleconsultation', status: 'Scheduled', notes: 'Teleconsultation for inhaler compliance review.' },
    { id: 'APT-208', facilityId: 'metro-gen', date: next2Days, time: '09:00 AM', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', department: 'General Internal Medicine', type: 'In-person Consultation', status: 'Confirmed', notes: 'Metabolic panel follow-up.' },
    { id: 'APT-209', facilityId: 'metro-gen', date: next3Days, time: '11:00 AM', patientId: 'P-20108', patientName: 'Chloe Bennett', mrn: 'MRN-20108', doctorId: 'DOC-204', doctorName: 'Dr. Carlos Santana', department: 'Orthopedic Trauma Surgery', type: 'Care Program Appointment', status: 'Scheduled', notes: 'Joint mobility evaluation.' },
    { id: 'APT-210', facilityId: 'metro-gen', date: next5Days, time: '02:30 PM', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', department: 'Emergency & Trauma', type: 'Follow-up Appointment', status: 'Scheduled', notes: 'Secondary wound healing review.' },

    // Metro General — Appointment History (4)
    { id: 'APT-207', facilityId: 'metro-gen', date: yesterday, time: '02:45 PM', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', department: 'General Internal Medicine', type: 'Follow-up Appointment', status: 'Completed', notes: 'Completed metabolic clinic follow-up.' },
    { id: 'APT-211', facilityId: 'metro-gen', date: past2Days, time: '10:00 AM', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', department: 'General Internal Medicine', type: 'In-person Consultation', status: 'Completed', notes: 'Geriatric vitals check cleared.' },
    { id: 'APT-212', facilityId: 'metro-gen', date: past3Days, time: '03:15 PM', patientId: 'P-20103', patientName: 'James Anderson', mrn: 'MRN-20103', doctorId: 'DOC-202', doctorName: 'Dr. Evelyn Zhao', department: 'Pulmonology & Respiratory Care', type: 'In-person Consultation', status: 'Cancelled', notes: 'Cancelled due to patient hospitalization.' },
    { id: 'APT-213', facilityId: 'metro-gen', date: past7Days, time: '08:45 AM', patientId: 'P-20104', patientName: 'Emma Williams', mrn: 'MRN-20104', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', department: 'Emergency & Trauma', type: 'In-person Consultation', status: 'Missed', notes: 'No show for morning suture review.' },

    // Highland Clinic — Today's Appointments (5 active + 2 completed visits)
    { id: 'APT-301', facilityId: 'highland', date: today, time: '08:30 AM', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', department: 'Family Practice & Ambulatory Care', type: 'Care Program Appointment', status: 'Checked-in', checkinTime: '08:20 AM', notes: 'Diabetes quarterly care review.' },
    { id: 'APT-302', facilityId: 'highland', date: today, time: '09:00 AM', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', doctorId: 'DOC-303', doctorName: 'Dr. Kwame Boateng', department: 'Endocrinology & Diabetes Clinic', type: 'Follow-up Appointment', status: 'In Consultation', checkinTime: '08:50 AM', notes: 'Gestational glucose tolerance review.' },
    { id: 'APT-303', facilityId: 'highland', date: today, time: '10:15 AM', patientId: 'P-30103', patientName: 'Liam O\'Connor', mrn: 'MRN-30103', doctorId: 'DOC-304', doctorName: 'Dr. Priya Sharma', department: 'Ophthalmology & Vision Health', type: 'In-person Consultation', status: 'Confirmed', notes: 'Diabetic retinopathy screening evaluation.' },
    { id: 'APT-304', facilityId: 'highland', date: today, time: '10:30 AM', patientId: 'P-30104', patientName: 'Maya Patel', mrn: 'MRN-30104', doctorId: 'DOC-301', doctorName: 'Dr. Nathan Ross', department: 'Obstetrics & Gynecology', type: 'In-person Consultation', status: 'Confirmed', notes: 'Routine antenatal check-up.' },
    { id: 'APT-305', facilityId: 'highland', date: today, time: '01:00 PM', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', department: 'Family Practice & Ambulatory Care', type: 'Teleconsultation', status: 'Scheduled', notes: 'Telehealth blood pressure tracking.' },
    { id: 'APT-314', facilityId: 'highland', date: today, time: '07:45 AM', patientId: 'P-30106', patientName: 'Fatimah Zahra', mrn: 'MRN-30106', doctorId: 'DOC-301', doctorName: 'Dr. Nathan Ross', department: 'Obstetrics & Gynecology', type: 'In-person Consultation', status: 'Completed Visit', checkinTime: '07:35 AM', checkoutTime: '08:25 AM', notes: 'First trimester wellness visit completed.' },
    { id: 'APT-315', facilityId: 'highland', date: today, time: '08:00 AM', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', doctorId: 'DOC-305', doctorName: 'Dr. Lucas Morales', department: 'Physical Medicine & Rehabilitation', type: 'In-person Consultation', status: 'Completed Visit', checkinTime: '07:50 AM', checkoutTime: '08:40 AM', notes: 'Rehab progress assessment finalized.' },

    // Highland Clinic — Upcoming Appointments (4)
    { id: 'APT-306', facilityId: 'highland', date: tomorrow, time: '02:30 PM', patientId: 'P-30106', patientName: 'Fatimah Zahra', mrn: 'MRN-30106', doctorId: 'DOC-305', doctorName: 'Dr. Lucas Morales', department: 'Physical Medicine & Rehabilitation', type: 'Follow-up Appointment', status: 'Scheduled', notes: 'Postnatal pelvic floor rehabilitation.' },
    { id: 'APT-308', facilityId: 'highland', date: next2Days, time: '09:15 AM', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', doctorId: 'DOC-305', doctorName: 'Dr. Lucas Morales', department: 'Physical Medicine & Rehabilitation', type: 'Care Program Appointment', status: 'Confirmed', notes: 'Geriatric mobility maintenance.' },
    { id: 'APT-309', facilityId: 'highland', date: next3Days, time: '11:00 AM', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', department: 'Family Practice & Ambulatory Care', type: 'In-person Consultation', status: 'Scheduled', notes: 'HbA1c test result interpretation.' },
    { id: 'APT-310', facilityId: 'highland', date: next5Days, time: '03:00 PM', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', doctorId: 'DOC-301', doctorName: 'Dr. Nathan Ross', department: 'Obstetrics & Gynecology', type: 'Follow-up Appointment', status: 'Scheduled', notes: 'Third trimester ultrasound scan review.' },

    // Highland Clinic — Appointment History (4)
    { id: 'APT-307', facilityId: 'highland', date: yesterday, time: '08:30 AM', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', doctorId: 'DOC-305', doctorName: 'Dr. Lucas Morales', department: 'Physical Medicine & Rehabilitation', type: 'In-person Consultation', status: 'Completed', notes: 'Completed gait training session.' },
    { id: 'APT-311', facilityId: 'highland', date: past2Days, time: '10:00 AM', patientId: 'P-30103', patientName: 'Liam O\'Connor', mrn: 'MRN-30103', doctorId: 'DOC-304', doctorName: 'Dr. Priya Sharma', department: 'Ophthalmology & Vision Health', type: 'In-person Consultation', status: 'Completed', notes: 'Fundoscopy examination complete.' },
    { id: 'APT-312', facilityId: 'highland', date: past3Days, time: '01:30 PM', patientId: 'P-30104', patientName: 'Maya Patel', mrn: 'MRN-30104', doctorId: 'DOC-301', doctorName: 'Dr. Nathan Ross', department: 'Obstetrics & Gynecology', type: 'In-person Consultation', status: 'Rescheduled', notes: 'Rescheduled to today due to patient scheduling conflict.' },
    { id: 'APT-313', facilityId: 'highland', date: past7Days, time: '09:00 AM', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', department: 'Family Practice & Ambulatory Care', type: 'Teleconsultation', status: 'Cancelled', notes: 'Cancelled due to power/connectivity issues.' }
  ];

  // 6. Walk-in Management (>= 4 per facility, total >= 12)
  const walkins = [
    // St. Jude (5)
    { id: 'WLK-101', token: 'Q-101', patientId: 'P-10822', patientName: 'Samuel Mensah', arrivalTime: '08:10 AM', department: 'General Medicine', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', priority: 'Emergency', status: 'In Consultation', facilityId: 'st-jude', reason: 'Acute chest tightness & palpitation evaluation', careProgramWalkin: false },
    { id: 'WLK-102', token: 'Q-102', patientId: 'P-10933', patientName: 'Grace Owusu', arrivalTime: '08:25 AM', department: 'Orthopedics', doctorId: 'DOC-104', doctorName: 'Dr. Michael Taylor', priority: 'Priority', status: 'Waiting', facilityId: 'st-jude', reason: 'Acute wrist sprain following fall', careProgramWalkin: false },
    { id: 'WLK-103', token: 'Q-103', patientId: 'P-10294', patientName: 'Marcus Vance', arrivalTime: '08:45 AM', department: 'General Medicine', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', priority: 'Normal', status: 'Waiting', facilityId: 'st-jude', reason: 'Unscheduled BP spike verification', careProgramWalkin: true },
    { id: 'WLK-104', token: 'Q-104', patientId: 'P-10419', patientName: 'David Kim', arrivalTime: '09:05 AM', department: 'Cardiology', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', priority: 'Normal', status: 'Waiting', facilityId: 'st-jude', reason: 'Care program prescription renewal query', careProgramWalkin: true },
    { id: 'WLK-105', token: 'Q-105', patientId: 'P-10550', patientName: 'Amara Okafor', arrivalTime: '09:15 AM', department: 'Pediatrics', doctorId: 'DOC-103', doctorName: 'Dr. Amina Diallo', priority: 'Normal', status: 'Waiting', facilityId: 'st-jude', reason: 'Allergic rash flare-up', careProgramWalkin: false },
    { id: 'WLK-106', token: 'Q-106', patientId: 'P-TEMP-002', patientName: 'Unknown Emergency Patient', arrivalTime: '08:55 AM', department: 'Cardiology', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', priority: 'Emergency', status: 'Waiting', facilityId: 'st-jude', reason: 'Emergency chest pain — Temporary ID TEMP-2026-002', careProgramWalkin: false },

    // Metro General (4)
    { id: 'WLK-201', token: 'Q-201', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', arrivalTime: '08:15 AM', department: 'Emergency & Trauma', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', priority: 'Emergency', status: 'In Consultation', facilityId: 'metro-gen', reason: 'Severe abdominal pain triage', careProgramWalkin: false },
    { id: 'WLK-202', token: 'Q-202', patientId: 'P-20106', patientName: 'Rachel Green', arrivalTime: '08:35 AM', department: 'Pulmonology & Respiratory Care', doctorId: 'DOC-202', doctorName: 'Dr. Evelyn Zhao', priority: 'Urgent', status: 'Waiting', facilityId: 'metro-gen', reason: 'Acute wheezing and persistent cough', careProgramWalkin: false },
    { id: 'WLK-203', token: 'Q-203', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', arrivalTime: '09:00 AM', department: 'General Internal Medicine', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', priority: 'Routine', status: 'Waiting', facilityId: 'metro-gen', reason: 'Routine medical clearance certificate', careProgramWalkin: false },
    { id: 'WLK-204', token: 'Q-204', patientId: 'P-20108', patientName: 'Chloe Bennett', arrivalTime: '09:20 AM', department: 'Orthopedic Trauma Surgery', doctorId: 'DOC-204', doctorName: 'Dr. Carlos Santana', priority: 'Routine', status: 'Waiting', facilityId: 'metro-gen', reason: 'Ankle taping and mobility assessment', careProgramWalkin: false },

    // Highland Clinic (4)
    { id: 'WLK-301', token: 'Q-301', patientId: 'P-30105', patientName: 'Joshua Davies', arrivalTime: '08:20 AM', department: 'Family Practice & Ambulatory Care', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', priority: 'Urgent', status: 'In Consultation', facilityId: 'highland', reason: 'Elevated morning fasting glucose check', careProgramWalkin: true },
    { id: 'WLK-302', token: 'Q-302', patientId: 'P-30106', patientName: 'Fatimah Zahra', arrivalTime: '08:40 AM', department: 'Obstetrics & Gynecology', doctorId: 'DOC-301', doctorName: 'Dr. Nathan Ross', priority: 'Routine', status: 'Waiting', facilityId: 'highland', reason: 'First trimester vitamin consultation', careProgramWalkin: true },
    { id: 'WLK-303', token: 'Q-303', patientId: 'P-30107', patientName: 'Benjamin Hayes', arrivalTime: '09:10 AM', department: 'Physical Medicine & Rehabilitation', doctorId: 'DOC-305', doctorName: 'Dr. Lucas Morales', priority: 'Routine', status: 'Waiting', facilityId: 'highland', reason: 'Knee brace adjustment', careProgramWalkin: false },
    { id: 'WLK-304', token: 'Q-304', patientId: 'P-30108', patientName: 'Selina Arthur', arrivalTime: '09:25 AM', department: 'Ophthalmology & Vision Health', doctorId: 'DOC-304', doctorName: 'Dr. Priya Sharma', priority: 'Routine', status: 'Waiting', facilityId: 'highland', reason: 'Sudden eye irritation following gardening', careProgramWalkin: false }
  ];

  // 7. Queue Management (>= 5 per facility, total >= 15)
  const queue = [
    // St. Jude (6)
    { token: 'Q-101', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', department: 'General Medicine', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', room: 'Consulting Room 102', arrivalTime: '08:10 AM', waitingDuration: '25 mins', priority: 'Emergency', status: 'In Consultation', facilityId: 'st-jude' },
    { token: 'Q-106', patientId: 'P-TEMP-002', patientName: 'Unknown Emergency Patient', mrn: 'TEMP-2026-002', department: 'Cardiology', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', room: 'Cardio Suite 204', arrivalTime: '08:55 AM', waitingDuration: '6 mins', priority: 'Emergency', status: 'Waiting', facilityId: 'st-jude' },
    { token: 'Q-102', patientId: 'P-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933', department: 'Orthopedics', doctorId: 'DOC-104', doctorName: 'Dr. Michael Taylor', room: 'Ortho Wing 108', arrivalTime: '08:25 AM', waitingDuration: '15 mins', priority: 'Priority', status: 'Waiting', facilityId: 'st-jude' },
    { token: 'Q-103', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', department: 'General Medicine', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', room: 'Consulting Room 102', arrivalTime: '08:45 AM', waitingDuration: '8 mins', priority: 'Normal', status: 'Waiting', facilityId: 'st-jude' },
    { token: 'Q-104', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', department: 'Cardiology', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', room: 'Cardio Suite 204', arrivalTime: '09:05 AM', waitingDuration: '5 mins', priority: 'Normal', status: 'Waiting', facilityId: 'st-jude' },
    { token: 'Q-105', patientId: 'P-10550', patientName: 'Amara Okafor', mrn: 'MRN-10550', department: 'Pediatrics', doctorId: 'DOC-103', doctorName: 'Dr. Amina Diallo', room: 'Pediatrics Room 114', arrivalTime: '09:15 AM', waitingDuration: '2 mins', priority: 'Normal', status: 'Waiting', facilityId: 'st-jude' },

    // Metro General (5)
    { token: 'Q-201', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', department: 'Emergency & Trauma', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', arrivalTime: '08:15 AM', waitingDuration: '20 mins', priority: 'Emergency', status: 'In Consultation', facilityId: 'metro-gen' },
    { token: 'Q-202', patientId: 'P-20106', patientName: 'Rachel Green', department: 'Pulmonology & Respiratory Care', doctorId: 'DOC-202', doctorName: 'Dr. Evelyn Zhao', arrivalTime: '08:35 AM', waitingDuration: '14 mins', priority: 'Urgent', status: 'Waiting', facilityId: 'metro-gen' },
    { token: 'Q-203', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', department: 'General Internal Medicine', doctorId: 'DOC-203', doctorName: 'Dr. Marcus Adeyemi', arrivalTime: '09:00 AM', waitingDuration: '9 mins', priority: 'Routine', status: 'Waiting', facilityId: 'metro-gen' },
    { token: 'Q-204', patientId: 'P-20108', patientName: 'Chloe Bennett', department: 'Orthopedic Trauma Surgery', doctorId: 'DOC-204', doctorName: 'Dr. Carlos Santana', arrivalTime: '09:20 AM', waitingDuration: '6 mins', priority: 'Routine', status: 'Waiting', facilityId: 'metro-gen' },
    { token: 'Q-205', patientId: 'P-20101', patientName: 'Daniel Thompson', department: 'Emergency & Trauma', doctorId: 'DOC-201', doctorName: 'Dr. Julian Ramirez', arrivalTime: '09:30 AM', waitingDuration: '3 mins', priority: 'Routine', status: 'Waiting', facilityId: 'metro-gen' },

    // Highland Clinic (5)
    { token: 'Q-301', patientId: 'P-30105', patientName: 'Joshua Davies', department: 'Family Practice & Ambulatory Care', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', arrivalTime: '08:20 AM', waitingDuration: '18 mins', priority: 'Urgent', status: 'In Consultation', facilityId: 'highland' },
    { token: 'Q-302', patientId: 'P-30106', patientName: 'Fatimah Zahra', department: 'Obstetrics & Gynecology', doctorId: 'DOC-301', doctorName: 'Dr. Nathan Ross', arrivalTime: '08:40 AM', waitingDuration: '12 mins', priority: 'Routine', status: 'Waiting', facilityId: 'highland' },
    { token: 'Q-303', patientId: 'P-30107', patientName: 'Benjamin Hayes', department: 'Physical Medicine & Rehabilitation', doctorId: 'DOC-305', doctorName: 'Dr. Lucas Morales', arrivalTime: '09:10 AM', waitingDuration: '7 mins', priority: 'Routine', status: 'Waiting', facilityId: 'highland' },
    { token: 'Q-304', patientId: 'P-30108', patientName: 'Selina Arthur', department: 'Ophthalmology & Vision Health', doctorId: 'DOC-304', doctorName: 'Dr. Priya Sharma', arrivalTime: '09:25 AM', waitingDuration: '4 mins', priority: 'Routine', status: 'Waiting', facilityId: 'highland' },
    { token: 'Q-305', patientId: 'P-30101', patientName: 'Isaac Quaye', department: 'Family Practice & Ambulatory Care', doctorId: 'DOC-302', doctorName: 'Dr. Hannah Lindqvist', arrivalTime: '09:35 AM', waitingDuration: '2 mins', priority: 'Routine', status: 'Waiting', facilityId: 'highland' }
  ];

  // 7b. Queue History (>= 4 per facility, completed / historical queue records)
  const queueHistory = [
    // St. Jude (4)
    {
      id: 'QH-101',
      token: 'Q-091',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      mrn: 'MRN-10294',
      department: 'General Medicine',
      doctorId: 'DOC-101',
      doctorName: 'Dr. Sarah Bennett',
      date: today,
      arrivalTime: '07:30 AM',
      consultationTime: '08:00 AM',
      checkoutTime: '08:35 AM',
      waitingDuration: '30 mins',
      totalDuration: '1h 05m',
      priority: 'Routine',
      status: 'Completed Visit',
      finalStatus: 'Completed Consultation',
      billingStatus: 'Cleared (Insured)',
      facilityId: 'st-jude'
    },
    {
      id: 'QH-102',
      token: 'Q-092',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      mrn: 'MRN-10822',
      department: 'Emergency & Trauma',
      doctorId: 'DOC-101',
      doctorName: 'Dr. Sarah Bennett',
      date: today,
      arrivalTime: '07:45 AM',
      consultationTime: '08:10 AM',
      checkoutTime: '08:40 AM',
      waitingDuration: '25 mins',
      totalDuration: '55 mins',
      priority: 'Emergency',
      status: 'Admitted',
      finalStatus: 'Admitted to Ward C',
      billingStatus: 'Pending Inpatient Settlement',
      facilityId: 'st-jude'
    },
    {
      id: 'QH-103',
      token: 'Q-093',
      patientId: 'P-10382',
      patientName: 'Elena Rostova',
      mrn: 'MRN-10382',
      department: 'Orthopedics',
      doctorId: 'DOC-104',
      doctorName: 'Dr. Michael Taylor',
      date: yesterday,
      arrivalTime: '09:00 AM',
      consultationTime: '09:20 AM',
      checkoutTime: '09:50 AM',
      waitingDuration: '20 mins',
      totalDuration: '50 mins',
      priority: 'Priority',
      status: 'Completed Visit',
      finalStatus: 'Referred to Physiotherapy',
      billingStatus: 'Cleared (Cashier)',
      facilityId: 'st-jude'
    },
    {
      id: 'QH-104',
      token: 'Q-094',
      patientId: 'P-10550',
      patientName: 'Amara Okafor',
      mrn: 'MRN-10550',
      department: 'General Medicine',
      doctorId: 'DOC-101',
      doctorName: 'Dr. Sarah Bennett',
      date: yesterday,
      arrivalTime: '10:15 AM',
      consultationTime: '10:35 AM',
      checkoutTime: '11:10 AM',
      waitingDuration: '20 mins',
      totalDuration: '55 mins',
      priority: 'Routine',
      status: 'Completed Visit',
      finalStatus: 'Referred to Laboratory',
      billingStatus: 'Cleared (Mobile Money)',
      facilityId: 'st-jude'
    },

    // Metro General (4)
    {
      id: 'QH-201',
      token: 'Q-191',
      patientId: 'P-20101',
      patientName: 'Daniel Thompson',
      mrn: 'MRN-20101',
      department: 'Emergency & Trauma',
      doctorId: 'DOC-201',
      doctorName: 'Dr. Julian Ramirez',
      date: today,
      arrivalTime: '07:15 AM',
      consultationTime: '07:35 AM',
      checkoutTime: '08:15 AM',
      waitingDuration: '20 mins',
      totalDuration: '1h 00m',
      priority: 'Emergency',
      status: 'Completed Visit',
      finalStatus: 'Discharged Home',
      billingStatus: 'Cleared (NHIS)',
      facilityId: 'metro-gen'
    },
    {
      id: 'QH-202',
      token: 'Q-192',
      patientId: 'P-20102',
      patientName: 'Sophia Mitchell',
      mrn: 'MRN-20102',
      department: 'General Internal Medicine',
      doctorId: 'DOC-203',
      doctorName: 'Dr. Marcus Adeyemi',
      date: today,
      arrivalTime: '08:00 AM',
      consultationTime: '08:25 AM',
      checkoutTime: '09:00 AM',
      waitingDuration: '25 mins',
      totalDuration: '1h 00m',
      priority: 'Priority',
      status: 'Completed Visit',
      finalStatus: 'Care Program Refill Complete',
      billingStatus: 'Cleared (Senior Citizen Waiver)',
      facilityId: 'metro-gen'
    },
    {
      id: 'QH-203',
      token: 'Q-193',
      patientId: 'P-20103',
      patientName: 'James Anderson',
      mrn: 'MRN-20103',
      department: 'Pulmonology & Respiratory Care',
      doctorId: 'DOC-202',
      doctorName: 'Dr. Evelyn Zhao',
      date: yesterday,
      arrivalTime: '08:30 AM',
      consultationTime: '08:50 AM',
      checkoutTime: '09:30 AM',
      waitingDuration: '20 mins',
      totalDuration: '1h 00m',
      priority: 'Routine',
      status: 'Admitted',
      finalStatus: 'Admitted to Respiratory Ward',
      billingStatus: 'Pending Inpatient Claim',
      facilityId: 'metro-gen'
    },
    {
      id: 'QH-204',
      token: 'Q-194',
      patientId: 'P-20104',
      patientName: 'Emma Williams',
      mrn: 'MRN-20104',
      department: 'Emergency & Trauma',
      doctorId: 'DOC-201',
      doctorName: 'Dr. Julian Ramirez',
      date: yesterday,
      arrivalTime: '11:00 AM',
      consultationTime: '11:15 AM',
      checkoutTime: '11:55 AM',
      waitingDuration: '15 mins',
      totalDuration: '55 mins',
      priority: 'Routine',
      status: 'Completed Visit',
      finalStatus: 'Suture Care & Dressing Complete',
      billingStatus: 'Cleared (Card Payment)',
      facilityId: 'metro-gen'
    },

    // Highland Clinic (4)
    {
      id: 'QH-301',
      token: 'Q-291',
      patientId: 'P-30101',
      patientName: 'Isaac Quaye',
      mrn: 'MRN-30101',
      department: 'Family Practice & Ambulatory Care',
      doctorId: 'DOC-302',
      doctorName: 'Dr. Hannah Lindqvist',
      date: today,
      arrivalTime: '07:30 AM',
      consultationTime: '07:50 AM',
      checkoutTime: '08:25 AM',
      waitingDuration: '20 mins',
      totalDuration: '55 mins',
      priority: 'Routine',
      status: 'Completed Visit',
      finalStatus: 'Completed Consultation',
      billingStatus: 'Cleared (Private Insurance)',
      facilityId: 'highland'
    },
    {
      id: 'QH-302',
      token: 'Q-292',
      patientId: 'P-30102',
      patientName: 'Abena Appiah',
      mrn: 'MRN-30102',
      department: 'Endocrinology & Diabetes Clinic',
      doctorId: 'DOC-303',
      doctorName: 'Dr. Kwame Boateng',
      date: today,
      arrivalTime: '08:15 AM',
      consultationTime: '08:35 AM',
      checkoutTime: '09:10 AM',
      waitingDuration: '20 mins',
      totalDuration: '55 mins',
      priority: 'Priority',
      status: 'Completed Visit',
      finalStatus: 'Lab Orders Issued & Cleared',
      billingStatus: 'Cleared (Maternal Health Grant)',
      facilityId: 'highland'
    },
    {
      id: 'QH-303',
      token: 'Q-293',
      patientId: 'P-30103',
      patientName: 'Liam O\'Connor',
      mrn: 'MRN-30103',
      department: 'Ophthalmology & Vision Health',
      doctorId: 'DOC-304',
      doctorName: 'Dr. Priya Sharma',
      date: yesterday,
      arrivalTime: '09:40 AM',
      consultationTime: '10:00 AM',
      checkoutTime: '10:45 AM',
      waitingDuration: '20 mins',
      totalDuration: '1h 05m',
      priority: 'Routine',
      status: 'Completed Visit',
      finalStatus: 'Vision Examination Completed',
      billingStatus: 'Cleared (Corporate Account)',
      facilityId: 'highland'
    },
    {
      id: 'QH-304',
      token: 'Q-294',
      patientId: 'P-30104',
      patientName: 'Maya Patel',
      mrn: 'MRN-30104',
      department: 'Obstetrics & Gynecology',
      doctorId: 'DOC-301',
      doctorName: 'Dr. Nathan Ross',
      date: yesterday,
      arrivalTime: '11:15 AM',
      consultationTime: '11:30 AM',
      checkoutTime: '12:10 PM',
      waitingDuration: '15 mins',
      totalDuration: '55 mins',
      priority: 'Routine',
      status: 'Completed Visit',
      finalStatus: 'Antenatal Review Completed',
      billingStatus: 'Cleared (Insured)',
      facilityId: 'highland'
    }
  ];

  // 8. Admissions (>= 4 per facility, total >= 12)
  // Statuses: Admission Requested, Bed Assignment Pending, Admitted, Transfer Requested, Discharge Coordination Pending
  const admissions = [
    // St. Jude (6 — covering all 4 Discharge Statuses: Pending Doctor Approval, Discharge Approved, Administrative Processing, Discharged)
    {
      id: 'ADM-101',
      patientId: 'P-10602',
      patientName: 'Ethan Brooks',
      mrn: 'MRN-10602',
      hospitalPatientId: 'ST-10602',
      medoraId: 'MED-PAT-005',
      admissionDate: `${yesterday} 07:45 AM`,
      type: 'Emergency',
      admissionCategory: 'Emergency',
      doctorId: 'DOC-102',
      doctorName: 'Dr. Robert Chen',
      department: 'Cardiology',
      ward: 'Acute Observation & Emergency Ward',
      wardCategory: 'Emergency / Observation',
      room: 'Bay 1',
      bed: 'EO-401',
      expectedDuration: '2–3 Days',
      guardian: 'Sarah Brooks (Spouse) — +1 (312) 555-7483',
      emergencyContactVerified: true,
      status: 'Admitted',
      dischargeStatus: 'Pending Doctor Approval',
      clinicalDischargeAuthorized: false,
      dischargeCoordination: 'Active inpatient cardiac monitoring',
      notes: 'Admitted per Dr. Robert Chen clinical evaluation.',
      bedOccupancyHistory: [
        { ward: 'Acute Observation & Emergency Ward', category: 'Emergency / Observation', bed: 'EO-401', dailyRate: 280.00, startDate: yesterday, endDate: null, billableDays: 2, active: true }
      ],
      transferHistory: [],
      recordedServices: [
        { serviceRecordId: 'SRV-101-1', patientId: 'P-10602', admissionId: 'ADM-101', category: 'Consultation', description: 'Inpatient Specialist Round (Cardiology)', qty: 2, unitPrice: 120.00, date: yesterday, serviceDateTime: `${yesterday} 10:30 AM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-101-2', patientId: 'P-10602', admissionId: 'ADM-101', category: 'Laboratory', description: 'Inpatient Cardiac & Metabolic Lab Panel', qty: 1, unitPrice: 160.00, date: yesterday, serviceDateTime: `${yesterday} 02:15 PM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-101-ORD-1', patientId: 'P-10602', admissionId: 'ADM-101', code: 'IPD-RAD-02', category: 'Radiology', description: 'Inpatient CT / Ultrasound Imaging (Ordered — Pending Completion)', qty: 1, unitPrice: 280.00, date: today, serviceDateTime: `${today} 09:40 AM`, serviceStatus: 'Ordered' }
      ],
      depositPaid: 250.00,
      linkedInvoiceId: 'INV-105',
      facilityId: 'st-jude'
    },
    {
      id: 'ADM-102',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      mrn: 'MRN-10294',
      hospitalPatientId: 'ST-10294',
      medoraId: 'MED-PAT-001',
      admissionDate: `${past3Days} 02:30 PM`,
      type: 'Planned',
      admissionCategory: 'Planned',
      doctorId: 'DOC-101',
      doctorName: 'Dr. Sarah Bennett',
      department: 'General Medicine',
      ward: 'Private Rooms — Executive Wing',
      wardCategory: 'Private Rooms',
      room: 'Suite 301',
      bed: 'PR-301',
      expectedDuration: '3 Days',
      guardian: 'Eleanor Vance (Spouse) — +1 (312) 555-2195',
      emergencyContactVerified: true,
      status: 'Discharge Approved',
      dischargeStatus: 'Discharge Approved',
      clinicalDischargeAuthorized: true,
      dischargeAuthorizedBy: 'Dr. Sarah Bennett',
      dischargeAuthorizedAt: `${today} 08:30 AM`,
      proposedDischargeDate: `${today} 02:00 PM`,
      dischargeDate: null,
      actualDischargeDate: null,
      dischargeCoordination: 'Doctor approved discharge — ready for Process Discharge',
      clinicalDischargeSummary: {
        summaryRef: 'DCS-2026-102',
        approvedBy: 'Dr. Sarah Bennett',
        approverRole: 'Internal Medicine & Preventive Cardiology',
        approvedAt: `${today} 08:30 AM`,
        proposedDischargeDate: `${today} 02:00 PM`,
        accessAuthorized: true,
        dischargeDiagnosis: 'Controlled Essential Hypertension with Resolved Mild Exertional Angina',
        clinicalCourse: 'Patient stabilized on oral antihypertensive therapy over 3 inpatient days. Cardiac markers and portable chest X-ray unremarkable. Transferred to Private Suite for final day rest.',
        dischargeMedications: 'Amlodipine 5mg PO OD; Atorvastatin 20mg PO ON; Aspirin 75mg PO OD.',
        followUpInstructions: 'Outpatient Cardiology & Internal Medicine review in 14 days at St. Jude Medical Center. Home BP log twice daily.'
      },
      notes: 'Transferred from General Ward to Private Room on day 3 per family request.',
      bedOccupancyHistory: [
        { ward: 'General Ward — Medical/Surgical', category: 'General Ward', bed: 'GW-102', dailyRate: 180.00, startDate: past3Days, endDate: yesterday, billableDays: 2, active: false },
        { ward: 'Private Rooms — Executive Wing', category: 'Private Rooms', bed: 'PR-301', dailyRate: 550.00, startDate: yesterday, endDate: today, billableDays: 1, active: true }
      ],
      transferHistory: [
        { id: 'TRF-101', date: `${yesterday} 11:00 AM`, fromWard: 'General Ward — Medical/Surgical', fromBed: 'GW-102', toWard: 'Private Rooms — Executive Wing', toBed: 'PR-301', reason: 'Patient/family request for private recovery room', recordedBy: 'Olivia Carter (REC-014)' }
      ],
      recordedServices: [
        { serviceRecordId: 'SRV-102-1', patientId: 'P-10294', admissionId: 'ADM-102', category: 'Consultation', description: 'Inpatient Specialist Round (Internal Medicine)', qty: 3, unitPrice: 120.00, date: past3Days, serviceDateTime: `${past3Days} 04:00 PM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-102-2', patientId: 'P-10294', admissionId: 'ADM-102', category: 'Procedure', description: 'Minor Inpatient Cardiac Monitoring Procedure', qty: 1, unitPrice: 350.00, date: past2Days, serviceDateTime: `${past2Days} 11:00 AM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-102-3', patientId: 'P-10294', admissionId: 'ADM-102', category: 'Laboratory', description: 'Inpatient Comprehensive Lab Panel', qty: 1, unitPrice: 160.00, date: past2Days, serviceDateTime: `${past2Days} 01:45 PM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-102-4', patientId: 'P-10294', admissionId: 'ADM-102', category: 'Radiology', description: 'Chest X-Ray (Inpatient Portable)', qty: 1, unitPrice: 180.00, date: yesterday, serviceDateTime: `${yesterday} 09:30 AM`, serviceStatus: 'Completed' }
      ],
      depositPaid: 500.00,
      linkedInvoiceId: 'INV-106',
      facilityId: 'st-jude'
    },
    {
      id: 'ADM-103',
      patientId: 'P-10382',
      patientName: 'Elena Rostova',
      mrn: 'MRN-10382',
      hospitalPatientId: 'ST-10382',
      medoraId: 'MED-PAT-002',
      admissionDate: `${past2Days} 09:15 AM`,
      type: 'Planned',
      admissionCategory: 'Planned',
      doctorId: 'DOC-104',
      doctorName: 'Dr. Michael Taylor',
      department: 'Orthopedics',
      ward: 'Semi-Private Rooms — Wing B',
      wardCategory: 'Semi-Private Rooms',
      room: 'Room 201',
      bed: 'SP-201',
      expectedDuration: '4–5 Days',
      guardian: 'Dmitri Rostov (Brother) — +1 (312) 555-4820',
      emergencyContactVerified: true,
      status: 'Admitted',
      dischargeStatus: 'Pending Doctor Approval',
      clinicalDischargeAuthorized: false,
      dischargeCoordination: 'Post-operative orthopedic recovery',
      notes: 'Doctor submitted transfer request TRR-2026-202 to Private Rooms.',
      bedOccupancyHistory: [
        { ward: 'Semi-Private Rooms — Wing B', category: 'Semi-Private Rooms', bed: 'SP-201', dailyRate: 320.00, startDate: past2Days, endDate: null, billableDays: 2, active: true }
      ],
      transferHistory: [],
      recordedServices: [
        { serviceRecordId: 'SRV-103-1', patientId: 'P-10382', admissionId: 'ADM-103', category: 'Procedure', description: 'Orthopedic Arthroscopic Procedure', qty: 1, unitPrice: 1200.00, date: past2Days, serviceDateTime: `${past2Days} 11:20 AM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-103-2', patientId: 'P-10382', admissionId: 'ADM-103', category: 'Radiology', description: 'Post-Op Knee Diagnostic X-Ray', qty: 1, unitPrice: 180.00, date: yesterday, serviceDateTime: `${yesterday} 08:50 AM`, serviceStatus: 'Completed' },
        { serviceRecordId: 'SRV-103-CAN-1', patientId: 'P-10382', admissionId: 'ADM-103', code: 'IPD-LAB-01', category: 'Laboratory', description: 'Duplicate Coagulation Panel (Cancelled — Not Billed)', qty: 1, unitPrice: 160.00, date: yesterday, serviceDateTime: `${yesterday} 03:00 PM`, serviceStatus: 'Cancelled' }
      ],
      depositPaid: 600.00,
      linkedInvoiceId: 'INV-107',
      facilityId: 'st-jude'
    },
    {
      id: 'ADM-104',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      mrn: 'MRN-10822',
      hospitalPatientId: 'ST-10822',
      medoraId: 'MED-PAT-007',
      admissionDate: `${yesterday} 08:50 AM`,
      type: 'Planned',
      admissionCategory: 'Planned',
      doctorId: 'DOC-101',
      doctorName: 'Dr. Sarah Bennett',
      department: 'General Medicine',
      ward: 'General Ward — Medical/Surgical',
      wardCategory: 'General Ward',
      room: 'Room 101',
      bed: 'GW-101',
      expectedDuration: '2 Days',
      guardian: 'Abena Mensah (Spouse) — +233 24 555 0183',
      emergencyContactVerified: true,
      status: 'Administrative Processing',
      dischargeStatus: 'Administrative Processing',
      clinicalDischargeAuthorized: true,
      dischargeAuthorizedBy: 'Dr. Sarah Bennett',
      dischargeAuthorizedAt: `${today} 09:00 AM`,
      proposedDischargeDate: `${today} 12:30 PM`,
      dischargeDate: null,
      actualDischargeDate: null,
      dischargeCoordination: 'In Administrative Processing — Final bill prepared',
      clinicalDischargeSummary: {
        summaryRef: 'DCS-2026-104',
        approvedBy: 'Dr. Sarah Bennett',
        approverRole: 'Internal Medicine',
        approvedAt: `${today} 09:00 AM`,
        proposedDischargeDate: `${today} 12:30 PM`,
        accessAuthorized: true,
        dischargeDiagnosis: 'Type 2 Diabetes Mellitus — Glycemic Stabilization Achieved',
        clinicalCourse: 'Fasting and post-prandial blood glucose stabilized over 48 hours following insulin adjustment and dietary counseling.',
        dischargeMedications: 'Metformin 1000mg PO BD; Empagliflozin 10mg PO OD.',
        followUpInstructions: 'Diabetes Care Program outpatient review in 7 days; bring home glucometer readings.'
      },
      notes: 'Glycemic stabilization complete; final billing and administrative exit in progress.',
      bedOccupancyHistory: [
        { ward: 'General Ward — Medical/Surgical', category: 'General Ward', bed: 'GW-101', dailyRate: 180.00, startDate: yesterday, endDate: today, billableDays: 2, active: true }
      ],
      transferHistory: [],
      recordedServices: [
        { serviceRecordId: 'SRV-104-1', category: 'Consultation', description: 'Inpatient Specialist Round (Internal Medicine)', qty: 2, unitPrice: 120.00, date: yesterday },
        { serviceRecordId: 'SRV-104-2', category: 'Laboratory', description: 'HbA1c & Metabolic Lab Panel', qty: 1, unitPrice: 140.00, date: yesterday }
      ],
      depositPaid: 200.00,
      linkedInvoiceId: 'INV-108',
      facilityId: 'st-jude'
    },
    {
      id: 'ADM-105',
      patientId: 'P-TEMP-001',
      patientName: 'Unknown Emergency Patient',
      mrn: 'TEMP-2026-001',
      hospitalPatientId: 'TEMP-2026-001',
      tempPatientId: 'TEMP-2026-001',
      isTemporary: true,
      medoraId: null,
      admissionDate: `${today} 07:30 AM`,
      type: 'Emergency',
      admissionCategory: 'Emergency',
      doctorId: 'DOC-104',
      doctorName: 'Dr. Michael Taylor',
      department: 'Emergency & Trauma',
      ward: 'Acute Observation & Emergency Ward',
      wardCategory: 'Emergency / Observation',
      room: 'Bay 2',
      bed: 'EO-402',
      expectedDuration: '24 Hours (Observation)',
      guardian: 'Not Available (Unidentified Emergency Arrival)',
      emergencyContactVerified: false,
      status: 'Admitted',
      dischargeStatus: 'Pending Doctor Approval',
      clinicalDischargeAuthorized: false,
      dischargeCoordination: 'Emergency stabilization in progress — Identity Pending Verification',
      notes: 'Admitted immediately under Temporary Patient ID TEMP-2026-001 without blocking for missing personal info.',
      bedOccupancyHistory: [
        { ward: 'Acute Observation & Emergency Ward', category: 'Emergency / Observation', bed: 'EO-402', dailyRate: 280.00, startDate: today, endDate: null, billableDays: 1, active: true }
      ],
      transferHistory: [],
      recordedServices: [
        { serviceRecordId: 'SRV-105-1', category: 'Consultation', description: 'Emergency Trauma Assessment', qty: 1, unitPrice: 180.00, date: today },
        { serviceRecordId: 'SRV-105-2', category: 'Radiology', description: 'Emergency Trauma X-Ray Series', qty: 1, unitPrice: 240.00, date: today }
      ],
      depositPaid: 0.00,
      facilityId: 'st-jude'
    },
    {
      id: 'ADM-100',
      patientId: 'P-10711',
      patientName: 'Olivia Wilson',
      mrn: 'MRN-10711',
      hospitalPatientId: 'ST-10711',
      medoraId: 'MED-PAT-006',
      admissionDate: `${past5Days} 11:00 AM`,
      type: 'Planned',
      admissionCategory: 'Planned',
      doctorId: 'DOC-103',
      doctorName: 'Dr. Amina Diallo',
      department: 'Pediatrics',
      ward: 'General Ward — Medical/Surgical',
      wardCategory: 'General Ward',
      room: 'Room 102',
      bed: 'GW-103',
      expectedDuration: '2 Days',
      guardian: 'Patricia Wilson (Mother) — +1 (312) 555-6392',
      emergencyContactVerified: true,
      status: 'Discharged',
      dischargeStatus: 'Discharged',
      clinicalDischargeAuthorized: true,
      dischargeAuthorizedBy: 'Dr. Amina Diallo',
      dischargeAuthorizedAt: `${past3Days} 09:30 AM`,
      proposedDischargeDate: `${past3Days} 11:30 AM`,
      dischargeDate: `${past3Days} 11:45 AM`,
      actualDischargeDate: `${past3Days} 11:45 AM`,
      dischargedBy: 'Olivia Carter (REC-014)',
      dischargeCoordination: 'Administrative discharge completed — Bed sanitized & returned to inventory',
      clinicalDischargeSummary: {
        summaryRef: 'DCS-2026-100',
        approvedBy: 'Dr. Amina Diallo',
        approverRole: 'Pediatrics & Adolescent Medicine',
        approvedAt: `${past3Days} 09:30 AM`,
        proposedDischargeDate: `${past3Days} 11:30 AM`,
        accessAuthorized: true,
        dischargeDiagnosis: 'Acute Viral Gastroenteritis with Mild Dehydration — Fully Resolved',
        clinicalCourse: 'Received 24-hour IV rehydration and oral electrolyte transition. Tolerating normal diet with stable vital signs.',
        dischargeMedications: 'Oral Rehydration Salts (ORS) PRN; Zinc 20mg PO OD × 10 days.',
        followUpInstructions: 'Return to Pediatrics Outpatient Clinic in 1 week or sooner if fever recurs.'
      },
      notes: 'Completed inpatient stay and settled final invoice.',
      bedOccupancyHistory: [
        { ward: 'General Ward — Medical/Surgical', category: 'General Ward', bed: 'GW-103', dailyRate: 180.00, startDate: past5Days, endDate: past3Days, billableDays: 2, active: false }
      ],
      transferHistory: [],
      recordedServices: [
        { serviceRecordId: 'SRV-100-1', category: 'Consultation', description: 'Inpatient Specialist Round (Pediatrics)', qty: 2, unitPrice: 120.00, date: past5Days },
        { serviceRecordId: 'SRV-100-2', category: 'Laboratory', description: 'Electrolytes & Complete Blood Count Panel', qty: 1, unitPrice: 160.00, date: past5Days }
      ],
      depositPaid: 760.00,
      linkedInvoiceId: 'INV-109',
      facilityId: 'st-jude'
    },

    // Metro General (4)
    {
      id: 'ADM-201',
      patientId: 'P-20103',
      patientName: 'James Anderson',
      mrn: 'MRN-20103',
      admissionDate: `${yesterday} 10:30 AM`,
      type: 'Direct Emergency Admission',
      ward: 'Ward M1 — Trauma & Emergency Recovery',
      room: 'Bay 3',
      bed: 'Bed T-02',
      guardian: 'Laura Anderson (Sister)',
      status: 'Admitted',
      dischargeCoordination: 'Trauma recovery monitoring',
      facilityId: 'metro-gen'
    },
    {
      id: 'ADM-202',
      patientId: 'P-20104',
      patientName: 'Emma Williams',
      mrn: 'MRN-20104',
      admissionDate: `${today} 07:15 AM`,
      type: 'Urgent Medical Admission',
      ward: 'Ward M2 — General Inpatient Medicine',
      room: 'Room 112',
      bed: 'Bed M2-05',
      guardian: 'Robert Williams (Father)',
      status: 'Admitted',
      dischargeCoordination: 'Inpatient antibiotic therapy',
      facilityId: 'metro-gen'
    },
    {
      id: 'ADM-203',
      patientId: 'P-20105',
      patientName: 'Kofi Mensah-Bonsu',
      mrn: 'MRN-20105',
      admissionDate: `${today} 08:45 AM`,
      type: 'Emergency Admission Request',
      ward: 'Ward M1 — Trauma & Emergency Recovery',
      room: 'Room 105',
      bed: 'Pending Assignment',
      guardian: 'Akua Mensah-Bonsu (Spouse)',
      status: 'Admission Requested',
      dischargeCoordination: 'Awaiting bed allocation from head nurse',
      facilityId: 'metro-gen'
    },
    {
      id: 'ADM-204',
      patientId: 'P-20102',
      patientName: 'Sophia Mitchell',
      mrn: 'MRN-20102',
      admissionDate: `${past3Days} 11:00 AM`,
      type: 'Elective Observation',
      ward: 'Ward M2 — General Inpatient Medicine',
      room: 'Room 116',
      bed: 'Bed M2-09',
      guardian: 'Arthur Mitchell (Spouse)',
      status: 'Discharge Coordination Pending',
      dischargeCoordination: 'Discharge clearance packet ready for patient access',
      facilityId: 'metro-gen'
    },

    // Highland Clinic (4)
    {
      id: 'ADM-301',
      patientId: 'P-30102',
      patientName: 'Abena Appiah',
      mrn: 'MRN-30102',
      admissionDate: `${today} 08:30 AM`,
      type: 'Short-Stay Maternity Observation',
      ward: 'Suite H1 — Short-Stay Maternity Unit',
      room: 'Suite 2',
      bed: 'Bed H1-01',
      guardian: 'Kojo Appiah (Spouse)',
      status: 'Admitted',
      dischargeCoordination: 'Maternal monitoring in progress',
      facilityId: 'highland'
    },
    {
      id: 'ADM-302',
      patientId: 'P-30107',
      patientName: 'Benjamin Hayes',
      mrn: 'MRN-30107',
      admissionDate: `${yesterday} 09:30 AM`,
      type: 'Day Surgery Recovery',
      ward: 'Suite H2 — Ambulatory Recovery Wing',
      room: 'Recovery Bay 4',
      bed: 'Bed H2-04',
      guardian: 'Evelyn Hayes (Daughter)',
      status: 'Discharge Coordination Pending',
      dischargeCoordination: 'Physiotherapy clearance completed',
      facilityId: 'highland'
    },
    {
      id: 'ADM-303',
      patientId: 'P-30101',
      patientName: 'Isaac Quaye',
      mrn: 'MRN-30101',
      admissionDate: `${today} 09:00 AM`,
      type: 'Day Observation Request',
      ward: 'Suite H2 — Ambulatory Recovery Wing',
      room: 'Recovery Bay 1',
      bed: 'Pending Assignment',
      guardian: 'Victoria Quaye (Spouse)',
      status: 'Pending Bed Assignment',
      dischargeCoordination: 'Glucose curve stabilization',
      facilityId: 'highland'
    },
    {
      id: 'ADM-304',
      patientId: 'P-30106',
      patientName: 'Fatimah Zahra',
      mrn: 'MRN-30106',
      admissionDate: `${today} 09:15 AM`,
      type: 'Ambulatory Observation',
      ward: 'Suite H1 — Short-Stay Maternity Unit',
      room: 'Suite 3',
      bed: 'Pending Assignment',
      guardian: 'Ibrahim Zahra (Spouse)',
      status: 'Admission Requested',
      dischargeCoordination: 'Antenatal observation request submitted',
      facilityId: 'highland'
    }
  ];

  // 9. Wards Data (>= 3 per facility)
  const wardsData = [
    // St. Jude (Categorized Wards with Read-Only Configured Daily Rates & 5 Bed Statuses)
    {
      id: 'W-SJ-01',
      facilityId: 'st-jude',
      name: 'General Ward — Medical/Surgical',
      wardName: 'General Ward — Medical/Surgical',
      category: 'General Ward',
      dailyRate: 180.00,
      headNurse: 'Sister Clara Osei',
      floor: 'Level 2, Block A',
      beds: [
        { bed: 'GW-101', room: 'Room 101', category: 'General Ward', dailyRate: 180.00, status: 'Occupied', patientId: 'P-10822', patientName: 'Samuel Mensah', admissionId: 'ADM-104' },
        { bed: 'GW-102', room: 'Room 101', category: 'General Ward', dailyRate: 180.00, status: 'Cleaning', patientId: null, patientName: '', notes: 'Vacated after Marcus Vance transfer' },
        { bed: 'GW-103', room: 'Room 102', category: 'General Ward', dailyRate: 180.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'GW-104', room: 'Room 102', category: 'General Ward', dailyRate: 180.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'GW-105', room: 'Room 103', category: 'General Ward', dailyRate: 180.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'GW-106', room: 'Room 103', category: 'General Ward', dailyRate: 180.00, status: 'Maintenance', patientId: null, patientName: '', notes: 'Bed rail inspection' }
      ]
    },
    {
      id: 'W-SJ-02',
      facilityId: 'st-jude',
      name: 'Semi-Private Rooms — Wing B',
      wardName: 'Semi-Private Rooms — Wing B',
      category: 'Semi-Private Rooms',
      dailyRate: 320.00,
      headNurse: 'Sister Joyce Mensah',
      floor: 'Level 2, Block B',
      beds: [
        { bed: 'SP-201', room: 'Room 201', category: 'Semi-Private Rooms', dailyRate: 320.00, status: 'Occupied', patientId: 'P-10382', patientName: 'Elena Rostova', admissionId: 'ADM-103' },
        { bed: 'SP-202', room: 'Room 201', category: 'Semi-Private Rooms', dailyRate: 320.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'SP-203', room: 'Room 202', category: 'Semi-Private Rooms', dailyRate: 320.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'SP-204', room: 'Room 202', category: 'Semi-Private Rooms', dailyRate: 320.00, status: 'Reserved', patientId: null, patientName: '', notes: 'Reserved for planned afternoon admission' }
      ]
    },
    {
      id: 'W-SJ-03',
      facilityId: 'st-jude',
      name: 'Private Rooms — Executive Wing',
      wardName: 'Private Rooms — Executive Wing',
      category: 'Private Rooms',
      dailyRate: 550.00,
      headNurse: 'Sister Janet Addo',
      floor: 'Level 3, Executive Wing',
      beds: [
        { bed: 'PR-301', room: 'Suite 301', category: 'Private Rooms', dailyRate: 550.00, status: 'Occupied', patientId: 'P-10294', patientName: 'Marcus Vance', admissionId: 'ADM-102' },
        { bed: 'PR-302', room: 'Suite 302', category: 'Private Rooms', dailyRate: 550.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'PR-303', room: 'Suite 303', category: 'Private Rooms', dailyRate: 550.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'PR-304', room: 'Suite 304', category: 'Private Rooms', dailyRate: 550.00, status: 'Cleaning', patientId: null, patientName: '' }
      ]
    },
    {
      id: 'W-SJ-04',
      facilityId: 'st-jude',
      name: 'Acute Observation & Emergency Ward',
      wardName: 'Acute Observation & Emergency Ward',
      category: 'Emergency / Observation',
      dailyRate: 280.00,
      headNurse: 'Nurse Supervisor Kevin Walsh',
      floor: 'Level 1, Block A',
      beds: [
        { bed: 'EO-401', room: 'Bay 1', category: 'Emergency / Observation', dailyRate: 280.00, status: 'Occupied', patientId: 'P-10602', patientName: 'Ethan Brooks', admissionId: 'ADM-101' },
        { bed: 'EO-402', room: 'Bay 2', category: 'Emergency / Observation', dailyRate: 280.00, status: 'Occupied', patientId: 'P-TEMP-001', patientName: 'Unknown Emergency Patient (TEMP-2026-001)', admissionId: 'ADM-105' },
        { bed: 'EO-403', room: 'Bay 3', category: 'Emergency / Observation', dailyRate: 280.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'EO-404', room: 'Bay 4', category: 'Emergency / Observation', dailyRate: 280.00, status: 'Available', patientId: null, patientName: '' },
        { bed: 'EO-405', room: 'Bay 5', category: 'Emergency / Observation', dailyRate: 280.00, status: 'Reserved', patientId: null, patientName: '', notes: 'Standby ambulance trauma bay' }
      ]
    },

    // Metro General
    { id: 'W-MG-01', facilityId: 'metro-gen', name: 'Ward M1 — Trauma & Emergency Recovery', totalBeds: 20, occupiedBeds: 17, availableBeds: 3, headNurse: 'Charge Nurse Anthony Cole', floor: 'Ground Floor, Trauma Wing' },
    { id: 'W-MG-02', facilityId: 'metro-gen', name: 'Ward M2 — General Inpatient Medicine', totalBeds: 28, occupiedBeds: 23, availableBeds: 5, headNurse: 'Sister Monica Danquah', floor: 'Floor 2, Main Tower' },
    { id: 'W-MG-03', facilityId: 'metro-gen', name: 'Ward M3 — Surgical Inpatient Unit', totalBeds: 22, occupiedBeds: 18, availableBeds: 4, headNurse: 'Nurse Gary Miller', floor: 'Floor 3, Surgical Pavilion' },

    // Highland Clinic
    { id: 'W-HL-01', facilityId: 'highland', name: 'Suite H1 — Short-Stay Maternity Unit', totalBeds: 10, occupiedBeds: 6, availableBeds: 4, headNurse: 'Midwife Supervisor Grace Agyeman', floor: 'Level 1, Maternity Pavilion' },
    { id: 'W-HL-02', facilityId: 'highland', name: 'Suite H2 — Ambulatory Recovery Wing', totalBeds: 12, occupiedBeds: 8, availableBeds: 4, headNurse: 'Charge Nurse Samuel Pratt', floor: 'Level 1, East Wing' },
    { id: 'W-HL-03', facilityId: 'highland', name: 'Suite H3 — Day Surgery Observation', totalBeds: 8, occupiedBeds: 5, availableBeds: 3, headNurse: 'Nurse Rachel Sterling', floor: 'Ground Floor, Wellness Wing' }
  ];

  // 10. Referrals (>= 4 per facility, total >= 12)
  // Statuses: Received, Pending Scheduling, Scheduled, Completed
  const referrals = [
    // St. Jude (4)
    { id: 'REF-101', facilityId: 'st-jude', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', referringProvider: 'Dr. Kwame Asante (Ridge Family Clinic)', referringFacility: 'Ridge Family Health Outpost', receivingDepartment: 'Cardiology', dateReceived: `${past3Days}`, priority: 'Urgent', status: 'Scheduled', appointmentDate: `${next2Days} 10:00 AM`, notes: 'Specialist ECG & echocardiogram review requested.' },
    { id: 'REF-102', facilityId: 'st-jude', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', referringProvider: 'Dr. Linda Larson (Community Medical)', referringFacility: 'North Shore Health Center', receivingDepartment: 'Orthopedics', dateReceived: `${yesterday}`, priority: 'Routine', status: 'Pending Scheduling', appointmentDate: 'Unscheduled', notes: 'Post-fracture stiffness, joint evaluation requested.' },
    { id: 'REF-103', facilityId: 'st-jude', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', referringProvider: 'Dr. Michael Taylor (Internal Referral)', referringFacility: 'St. Jude Orthopedics', receivingDepartment: 'Cardiology', dateReceived: `${past7Days}`, priority: 'Routine', status: 'Completed', appointmentDate: `${yesterday} 09:30 AM`, notes: 'Pre-operative cardiovascular clearance completed.' },
    { id: 'REF-104', facilityId: 'st-jude', patientId: 'P-10550', patientName: 'Amara Okafor', mrn: 'MRN-10550', referringProvider: 'Dr. Sarah Bennett', referringFacility: 'St. Jude General Medicine', receivingDepartment: 'Dermatology', dateReceived: `${today}`, priority: 'Routine', status: 'Received', appointmentDate: 'Unscheduled', notes: 'Dermatology consult for recalcitrant dermatitis.' },

    // Metro General (4)
    { id: 'REF-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', referringProvider: 'Dr. Victor Mensah', referringFacility: 'Metro Urgent Care Center', receivingDepartment: 'Orthopedic Trauma Surgery', dateReceived: `${past3Days}`, priority: 'Urgent', status: 'Scheduled', appointmentDate: `${tomorrow} 10:30 AM`, notes: 'Evaluation of complex malleolar ankle trauma.' },
    { id: 'REF-202', facilityId: 'metro-gen', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', referringProvider: 'Dr. Susan Ward', referringFacility: 'Lincoln Park Seniors Clinic', receivingDepartment: 'General Internal Medicine', dateReceived: `${yesterday}`, priority: 'Routine', status: 'Pending Scheduling', appointmentDate: 'Unscheduled', notes: 'Geriatric comprehensive polypharmacy review.' },
    { id: 'REF-203', facilityId: 'metro-gen', patientId: 'P-20104', patientName: 'Emma Williams', mrn: 'MRN-20104', referringProvider: 'Dr. Julian Ramirez', referringFacility: 'Metro General Emergency Bay', receivingDepartment: 'Pulmonology & Respiratory Care', dateReceived: `${past7Days}`, priority: 'Routine', status: 'Completed', appointmentDate: `${past3Days} 11:00 AM`, notes: 'Post-discharge pulmonary spirometry evaluation.' },
    { id: 'REF-204', facilityId: 'metro-gen', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', referringProvider: 'Dr. Alan Harper', referringFacility: 'Lakeview Family Clinic', receivingDepartment: 'Emergency & Trauma', dateReceived: `${today}`, priority: 'Urgent', status: 'Received', appointmentDate: 'Unscheduled', notes: 'Direct referral for acute dyspnea workup.' },

    // Highland Clinic (4)
    { id: 'REF-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', referringProvider: 'Dr. George Barnes', referringFacility: 'Evanston Community Health', receivingDepartment: 'Endocrinology & Diabetes Clinic', dateReceived: `${past3Days}`, priority: 'Routine', status: 'Scheduled', appointmentDate: `${next2Days} 09:00 AM`, notes: 'Uncontrolled HbA1c specialist management.' },
    { id: 'REF-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', referringProvider: 'Dr. Hannah Lindqvist', referringFacility: 'Medora Highland Family Desk', receivingDepartment: 'Obstetrics & Gynecology', dateReceived: `${yesterday}`, priority: 'Routine', status: 'Pending Scheduling', appointmentDate: 'Unscheduled', notes: 'Second trimester anatomy ultrasound booking.' },
    { id: 'REF-303', facilityId: 'highland', patientId: 'P-30103', patientName: 'Liam O\'Connor', mrn: 'MRN-30103', referringProvider: 'Dr. Kwame Boateng', referringFacility: 'Medora Highland Endocrinology', receivingDepartment: 'Ophthalmology & Vision Health', dateReceived: `${past7Days}`, priority: 'Routine', status: 'Completed', appointmentDate: `${yesterday} 10:15 AM`, notes: 'Completed annual diabetic fundus photography.' },
    { id: 'REF-304', facilityId: 'highland', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', referringProvider: 'Dr. Paul Henderson', referringFacility: 'NorthShore Spine Clinic', receivingDepartment: 'Physical Medicine & Rehabilitation', dateReceived: `${today}`, priority: 'Routine', status: 'Received', appointmentDate: 'Unscheduled', notes: 'Physical rehabilitation for degenerative lumbar facet.' }
  ];

  // 11. Laboratory Coordination (>= 4 per facility, total >= 12)
  // Masked: No clinical blood chemistry values or diagnoses. Only order status, collection readiness, guidance.
  const labAppointments = [
    // St. Jude (4)
    { id: 'LAB-101', bookingId: 'LAB-2026-101', facilityId: 'st-jude', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', healthId: 'MID-GH-829410', requestRef: 'LR-2026-8910', authRequestRef: 'LR-2026-8910', testType: 'Cardiovascular Risk Panel', appointmentDate: `${today} 08:30 AM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Phlebotomy Room 2', room: 'Phlebotomy Room 2', status: 'Completed', orderingDoctor: 'Dr. Sarah Bennett (Cardiology)', fastTrack: false, priority: 'Routine', prepNotice: 'Patient verified 10-hour fasting completed.', note: 'Patient arrived and collection finalized.' },
    { id: 'LAB-102', bookingId: 'LAB-2026-102', facilityId: 'st-jude', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', healthId: 'MID-GH-829411', requestRef: 'LR-2026-8911', authRequestRef: 'LR-2026-8911', testType: 'Hypertension Monitoring Bloodwork', appointmentDate: `${today} 10:15 AM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Main Diagnostic Lab (Bay 2)', room: 'Main Diagnostic Lab', status: 'Pending Collection', orderingDoctor: 'Dr. Sarah Bennett (Cardiology)', fastTrack: false, priority: 'Routine', prepNotice: 'Sample collection kit staged. Awaiting phlebotomist call.', note: 'Patient waiting in laboratory sub-lounge.' },
    { id: 'LAB-103', bookingId: 'LAB-2026-103', facilityId: 'st-jude', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', healthId: 'MID-GH-829416', requestRef: 'LR-2026-8912', authRequestRef: 'LR-2026-8912', testType: 'Urgent Troponin & Cardiac Enzymes', appointmentDate: `${today} 11:00 AM`, collectionType: 'STAT Cardiac Venipuncture', collectionLocation: 'STAT Trauma Lab Bay', room: 'STAT Lab Bay', status: 'Sample Collected', orderingDoctor: 'Dr. Robert Chen (Cardiology)', fastTrack: true, priority: 'Emergency', prepNotice: 'STAT run finished. Specimen routed directly to laboratory pathology.', note: 'STAT priority specimen processed.' },
    { id: 'LAB-104', bookingId: 'LAB-2026-104', facilityId: 'st-jude', patientId: 'P-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933', healthId: 'MID-GH-829417', requestRef: 'LR-2026-8913', authRequestRef: 'LR-2026-8913', testType: 'Orthopedic Pre-Op Inflammatory Markers', appointmentDate: `${today} 02:30 PM`, collectionType: 'Routine Diagnostic Panel', collectionLocation: 'Phlebotomy Room 1', room: 'Phlebotomy Room 1', status: 'Scheduled', orderingDoctor: 'Dr. Michael Taylor (Orthopedics)', fastTrack: false, priority: 'Routine', prepNotice: 'Awaiting patient arrival at laboratory front desk.', note: 'Token issued at check-in counter.' },

    // Metro General (4)
    { id: 'LAB-201', bookingId: 'LAB-2026-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', healthId: 'MID-GH-920101', requestRef: 'LR-2026-9201', authRequestRef: 'LR-2026-9201', testType: 'Comprehensive Metabolic Panel', appointmentDate: `${today} 08:15 AM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Metro Phlebotomy Bay 1', room: 'Metro Phlebotomy Bay 1', status: 'Completed', orderingDoctor: 'Dr. Marcus Vance (Emergency Trauma)', fastTrack: false, priority: 'Routine', prepNotice: 'Fasting status confirmed by front intake.', note: 'Intake phlebotomy token verified.' },
    { id: 'LAB-202', bookingId: 'LAB-2026-202', facilityId: 'metro-gen', patientId: 'P-20103', patientName: 'James Anderson', mrn: 'MRN-20103', healthId: 'MID-GH-920103', requestRef: 'LR-2026-9202', authRequestRef: 'LR-2026-9202', testType: 'Arterial Blood Gas & STAT Lactate', appointmentDate: `${today} 09:45 AM`, collectionType: 'STAT Arterial Collection', collectionLocation: 'Trauma STAT Lab', room: 'Trauma STAT Lab', status: 'Sample Collected', orderingDoctor: 'Dr. Marcus Vance (Emergency Trauma)', fastTrack: true, priority: 'Emergency', prepNotice: 'STAT specimen processed. Routed to analytical track.', note: 'Trauma priority collection cleared.' },
    { id: 'LAB-203', bookingId: 'LAB-2026-203', facilityId: 'metro-gen', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', mrn: 'MRN-20105', healthId: 'MID-GH-920105', requestRef: 'LR-2026-9203', authRequestRef: 'LR-2026-9203', testType: 'Lipid & Glycemic Profile', appointmentDate: `${today} 11:15 AM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Main Lab Tower (Counter 3)', room: 'Main Lab Tower', status: 'Pending Collection', orderingDoctor: 'Dr. James Wilson (Internal Medicine)', fastTrack: false, priority: 'Routine', prepNotice: 'Awaiting phlebotomy call token.', note: 'Patient in reception queue.' },
    { id: 'LAB-204', bookingId: 'LAB-2026-204', facilityId: 'metro-gen', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', healthId: 'MID-GH-920106', requestRef: 'LR-2026-9204', authRequestRef: 'LR-2026-9204', testType: 'Sputum & Blood Culture Screening', appointmentDate: `${today} 03:00 PM`, collectionType: 'Specimen Collection & Sputum', collectionLocation: 'Metro Phlebotomy Bay 2', room: 'Metro Phlebotomy Bay 2', status: 'Scheduled', orderingDoctor: 'Dr. Lisa Cuddy (Pediatrics & Family)', fastTrack: false, priority: 'Urgent', prepNotice: 'Collection kit prepared for respiratory clinic intake.', note: 'Scheduled for afternoon collection.' },

    // Highland Clinic (4)
    { id: 'LAB-301', bookingId: 'LAB-2026-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', healthId: 'MID-GH-730101', requestRef: 'LR-2026-7301', authRequestRef: 'LR-2026-7301', testType: 'Glycated Hemoglobin (HbA1c) Point of Care', appointmentDate: `${today} 08:35 AM`, collectionType: 'Point-of-Care Capillary Blood', collectionLocation: 'Rapid Diagnostic Suite', room: 'Rapid Diagnostic Suite', status: 'Completed', orderingDoctor: 'Dr. Kwame Boateng (Endocrinology)', fastTrack: false, priority: 'Routine', prepNotice: 'Point-of-care specimen collection completed.', note: 'Token verified by highland phlebotomist.' },
    { id: 'LAB-302', bookingId: 'LAB-2026-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', healthId: 'MID-GH-730102', requestRef: 'LR-2026-7302', authRequestRef: 'LR-2026-7302', testType: 'Maternal Complete Blood Count & Ferritin', appointmentDate: `${today} 10:00 AM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Suite H Phlebotomy', room: 'Suite H Phlebotomy', status: 'Pending Collection', orderingDoctor: 'Dr. Hannah Lindqvist (Obstetrics)', fastTrack: false, priority: 'Routine', prepNotice: 'Specimen barcode labeled. Patient queued for phlebotomy room.', note: 'Maternity diagnostic collection queued.' },
    { id: 'LAB-303', bookingId: 'LAB-2026-303', facilityId: 'highland', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', healthId: 'MID-GH-730105', requestRef: 'LR-2026-7303', authRequestRef: 'LR-2026-7303', testType: 'Renal Function & Electrolyte Panel', appointmentDate: `${today} 11:30 AM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Highland Core Lab', room: 'Highland Core Lab', status: 'Sample Collected', orderingDoctor: 'Dr. Paul Henderson (Family Medicine)', fastTrack: false, priority: 'Routine', prepNotice: 'Specimen drawn and transferred to centrifugation.', note: 'Specimen in transit to lab.' },
    { id: 'LAB-304', bookingId: 'LAB-2026-304', facilityId: 'highland', patientId: 'P-30106', patientName: 'Fatimah Zahra', mrn: 'MRN-30106', healthId: 'MID-GH-730106', requestRef: 'LR-2026-7304', authRequestRef: 'LR-2026-7304', testType: 'Thyroid Function Screening (TSH & Free T4)', appointmentDate: `${today} 01:45 PM`, collectionType: 'Phlebotomy / Venipuncture', collectionLocation: 'Suite H Phlebotomy', room: 'Suite H Phlebotomy', status: 'Scheduled', orderingDoctor: 'Dr. Paul Henderson (Family Medicine)', fastTrack: false, priority: 'Routine', prepNotice: 'Patient waiting in laboratory reception area.', note: 'Scheduled slot confirmed.' }
  ];

  // 12. Pharmacy Coordination (>= 4 per facility, total >= 12)
  // Masked: No drug names, dosages, or chemical formulations.
  // Columns: Patient, Prescription Reference, Assigned Pharmacy Location, Processing Status, Payment Clearance, Pickup Status
  const pharmacyOrders = [
    // St. Jude (4) - Matching requested exact synthetic records!
    { id: 'PHARM-101', facilityId: 'st-jude', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', rxRef: 'RX-2026-3101', pharmacyLocation: 'Outpatient Pharmacy (Counter 3)', assignedPharmacy: 'Outpatient Pharmacy (Counter 3)', processingStatus: 'Ready', paymentStatus: 'Paid', pickupStatus: 'Awaiting Pickup', token: 'RX-101', notes: 'Direct patient to Counter 3 with payment receipt.' },
    { id: 'PHARM-102', facilityId: 'st-jude', patientId: 'P-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933', rxRef: 'RX-2026-3102', pharmacyLocation: 'Main Pharmacy (Ground Floor)', assignedPharmacy: 'Main Pharmacy (Ground Floor)', processingStatus: 'Processing', paymentStatus: 'Pending', pickupStatus: 'Not Ready', token: 'RX-102', notes: 'Requires cashier settlement before medication dispense.' },
    { id: 'PHARM-103', facilityId: 'st-jude', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', rxRef: 'RX-2026-3103', pharmacyLocation: 'Outpatient Pharmacy (Counter 2)', assignedPharmacy: 'Outpatient Pharmacy (Counter 2)', processingStatus: 'Ready', paymentStatus: 'Paid', pickupStatus: 'Awaiting Pickup', token: 'RX-103', notes: 'Prescription verified. Ready for immediate patient collection.' },
    { id: 'PHARM-104', facilityId: 'st-jude', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', rxRef: 'RX-2026-3104', pharmacyLocation: 'Main Pharmacy (Ground Floor)', assignedPharmacy: 'Main Pharmacy (Ground Floor)', processingStatus: 'Completed', paymentStatus: 'Paid', pickupStatus: 'Collected', token: 'RX-104', notes: 'Medications collected and signed for by patient.' },

    // Metro General (4)
    { id: 'PHARM-201', facilityId: 'metro-gen', patientId: 'P-20103', patientName: 'James Anderson', mrn: 'MRN-20103', rxRef: 'RX-2026-4201', pharmacyLocation: 'Inpatient Emergency Pharmacy', assignedPharmacy: 'Inpatient Emergency Pharmacy', processingStatus: 'Ready', paymentStatus: 'Paid', pickupStatus: 'Awaiting Pickup', token: 'RX-201', notes: 'Emergency post-trauma pack ready for bedside delivery.' },
    { id: 'PHARM-202', facilityId: 'metro-gen', patientId: 'P-20104', patientName: 'Emma Williams', mrn: 'MRN-20104', rxRef: 'RX-2026-4202', pharmacyLocation: 'Metro Outpatient Pharmacy', assignedPharmacy: 'Metro Outpatient Pharmacy', processingStatus: 'Processing', paymentStatus: 'Pending', pickupStatus: 'Not Ready', token: 'RX-202', notes: 'Prescription awaiting insurance claim adjudication.' },
    { id: 'PHARM-203', facilityId: 'metro-gen', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', mrn: 'MRN-20105', rxRef: 'RX-2026-4203', pharmacyLocation: 'Metro Outpatient Pharmacy', assignedPharmacy: 'Metro Outpatient Pharmacy', processingStatus: 'Ready', paymentStatus: 'Paid', pickupStatus: 'Awaiting Pickup', token: 'RX-203', notes: 'Cashier clearance complete. Patient directed to Window 2.' },
    { id: 'PHARM-204', facilityId: 'metro-gen', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', rxRef: 'RX-2026-4204', pharmacyLocation: 'Central Hospital Dispensary', assignedPharmacy: 'Central Hospital Dispensary', processingStatus: 'Completed', paymentStatus: 'Paid', pickupStatus: 'Collected', token: 'RX-204', notes: 'Package collected at front desk discharge check.' },

    // Highland Clinic (4)
    { id: 'PHARM-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', rxRef: 'RX-2026-5301', pharmacyLocation: 'Highland Specialty Dispensary', assignedPharmacy: 'Highland Specialty Dispensary', processingStatus: 'Ready', paymentStatus: 'Paid', pickupStatus: 'Awaiting Pickup', token: 'RX-301', notes: 'Chronic care refill package packaged and verified.' },
    { id: 'PHARM-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', rxRef: 'RX-2026-5302', pharmacyLocation: 'Highland Specialty Dispensary', assignedPharmacy: 'Highland Specialty Dispensary', processingStatus: 'Processing', paymentStatus: 'Pending', pickupStatus: 'Not Ready', token: 'RX-302', notes: 'Awaiting co-pay receipt from front cashier desk.' },
    { id: 'PHARM-303', facilityId: 'highland', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', rxRef: 'RX-2026-5303', pharmacyLocation: 'Highland Ambulatory Pharmacy', assignedPharmacy: 'Highland Ambulatory Pharmacy', processingStatus: 'Ready', paymentStatus: 'Paid', pickupStatus: 'Awaiting Pickup', token: 'RX-303', notes: 'Prescription ready for pickup at Counter 1.' },
    { id: 'PHARM-304', facilityId: 'highland', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', rxRef: 'RX-2026-5304', pharmacyLocation: 'Highland Ambulatory Pharmacy', assignedPharmacy: 'Highland Ambulatory Pharmacy', processingStatus: 'Completed', paymentStatus: 'Paid', pickupStatus: 'Collected', token: 'RX-304', notes: 'Collected by daughter (Evelyn Hayes) with ID verification.' }
  ];

  // 13. Care Programs (>= 4 enrolled per facility, total >= 12)
  const carePrograms = [
    // St. Jude (4)
    { id: 'CP-101', facilityId: 'st-jude', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', programName: 'Hypertension Care Program', enrollmentDate: '2025-10-14', coordinator: 'Nurse Sarah Mensah', nextReviewDate: `${next2Days}`, status: 'Active Enrolled', stage: 'Maintenance Phase' },
    { id: 'CP-102', facilityId: 'st-jude', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', programName: 'Hypertension Care Program', enrollmentDate: '2026-01-20', coordinator: 'Nurse Sarah Mensah', nextReviewDate: `${today}`, status: 'Scheduled Review', stage: 'Bi-weekly BP Optimization' },
    { id: 'CP-103', facilityId: 'st-jude', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', programName: 'Diabetes Type 2 Management', enrollmentDate: '2026-02-15', coordinator: 'Clinical Officer Kwame Darko', nextReviewDate: `${next3Days}`, status: 'Active Enrolled', stage: 'Glycemic Counseling' },
    { id: 'CP-104', facilityId: 'st-jude', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', programName: 'Geriatric Active Living', enrollmentDate: '2026-03-01', coordinator: 'Nurse Beatrice Osei', nextReviewDate: `${tomorrow}`, status: 'Pending Lab Follow-up', stage: 'Mobility & Wellness Tracking' },

    // Metro General (4)
    { id: 'CP-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', programName: 'Hypertension Care Program', enrollmentDate: '2026-02-10', coordinator: 'Nurse Anthony Cole', nextReviewDate: `${next2Days}`, status: 'Active Enrolled', stage: 'Post-Trauma Cardioprotective Track' },
    { id: 'CP-202', facilityId: 'metro-gen', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', programName: 'Geriatric Active Living', enrollmentDate: '2025-11-20', coordinator: 'Sister Monica Danquah', nextReviewDate: `${today}`, status: 'Scheduled Review', stage: 'Fall Prevention & Bone Density' },
    { id: 'CP-203', facilityId: 'metro-gen', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', mrn: 'MRN-20105', programName: 'Diabetes Type 2 Management', enrollmentDate: '2026-01-18', coordinator: 'Nurse Gary Miller', nextReviewDate: `${next3Days}`, status: 'Active Enrolled', stage: 'Metabolic & Dietary Phase' },
    { id: 'CP-204', facilityId: 'metro-gen', patientId: 'P-20108', patientName: 'Chloe Bennett', mrn: 'MRN-20108', programName: 'Asthma & Respiratory Support', enrollmentDate: '2026-03-12', coordinator: 'Nurse Anthony Cole', nextReviewDate: `${tomorrow}`, status: 'Active Enrolled', stage: 'Peak Flow Monitoring' },

    // Highland Clinic (4)
    { id: 'CP-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', programName: 'Diabetes Type 2 Management', enrollmentDate: '2025-12-05', coordinator: 'Nurse Supervisor Grace Agyeman', nextReviewDate: `${today}`, status: 'Scheduled Review', stage: 'Quarterly HbA1c Review' },
    { id: 'CP-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', programName: 'Maternal & Infant Wellness', enrollmentDate: '2026-02-01', coordinator: 'Midwife Supervisor Grace Agyeman', nextReviewDate: `${next2Days}`, status: 'Active Enrolled', stage: 'Antenatal Nutrition & Vitals' },
    { id: 'CP-303', facilityId: 'highland', patientId: 'P-30103', patientName: 'Liam O\'Connor', mrn: 'MRN-30103', programName: 'Hypertension Care Program', enrollmentDate: '2026-01-10', coordinator: 'Nurse Samuel Pratt', nextReviewDate: `${next3Days}`, status: 'Active Enrolled', stage: 'Ambulatory Tele-monitoring' },
    { id: 'CP-304', facilityId: 'highland', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', programName: 'Geriatric Active Living', enrollmentDate: '2025-09-15', coordinator: 'Nurse Rachel Sterling', nextReviewDate: `${tomorrow}`, status: 'Active Enrolled', stage: 'Joint Mobility & Physio Regimen' }
  ];

  // 14. Patient Identity (>= 4 per facility, total >= 12)
  const identityRecords = [
    // St. Jude (7 including temporary emergency records)
    { id: 'ID-101', facilityId: 'st-jude', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', healthId: 'MID-GH-829410', medoraId: 'MED-PAT-001', identityRef: 'GHA-718294012-3', idNumber: 'GHA-718294012-3', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Olivia Carter (REC-014)', dateVerified: `${past7Days} 09:18 AM`, notes: 'Biometric chip read confirmed against national registry.' },
    { id: 'ID-102', facilityId: 'st-jude', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', healthId: 'MID-GH-829412', medoraId: 'MED-PAT-002', identityRef: 'GHA-920184719-1', idNumber: 'GHA-920184719-1', verificationMethod: 'National Passport (Physical Inspection)', idType: 'Passport', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Olivia Carter (REC-014)', dateVerified: `${past7Days} 10:48 AM`, notes: 'Physical passport inspected and copy archived.' },
    { id: 'ID-103', facilityId: 'st-jude', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', healthId: 'MID-GH-829414', medoraId: 'MED-PAT-005', identityRef: 'GHA-582910481-4', idNumber: 'GHA-582910481-4', verificationMethod: 'Ghana Card (Pending Biometrics)', idType: 'Ghana Card', verificationStatus: 'Pending Verification', status: 'Pending Verification', verifiedBy: 'Unassigned', dateVerified: 'Pending', notes: 'Emergency admission; companion presented photocopied card.' },
    { id: 'ID-104', facilityId: 'st-jude', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', healthId: 'MID-GH-829416', medoraId: 'MED-PAT-007', identityRef: 'GHA-492018291-7', idNumber: 'GHA-492018291-7', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Olivia Carter (REC-014)', dateVerified: `${today} 08:28 AM`, notes: 'Verified and linked to active NHIS card.' },
    { id: 'ID-105', facilityId: 'st-jude', patientId: 'P-TEMP-001', tempPatientId: 'TEMP-2026-001', isTemporary: true, patientName: 'Unknown Emergency Patient', mrn: 'TEMP-2026-001', healthId: 'PENDING-VERIFICATION', identityRef: 'Temporary Emergency ID', idNumber: 'TEMP-2026-001', verificationMethod: 'Emergency Rapid Intake', idType: 'Temporary Emergency Record', verificationStatus: 'Pending Verification', status: 'Pending Verification', verifiedBy: 'Unassigned', dateVerified: 'Pending', notes: 'Admitted via ambulance (ADM-105) without identification. Awaiting identity update or Medora ID linking.' },
    { id: 'ID-106', facilityId: 'st-jude', patientId: 'P-TEMP-002', tempPatientId: 'TEMP-2026-002', isTemporary: true, patientName: 'Unknown Emergency Patient', mrn: 'TEMP-2026-002', healthId: 'PENDING-VERIFICATION', identityRef: 'Temporary Emergency ID', idNumber: 'TEMP-2026-002', verificationMethod: 'Emergency Rapid Intake', idType: 'Temporary Emergency Record', verificationStatus: 'Pending Verification', status: 'Pending Verification', verifiedBy: 'Unassigned', dateVerified: 'Pending', notes: 'Walk-in emergency chest pain (Queue Q-106). Awaiting family contact or Medora ID verification.' },
    { id: 'ID-107', facilityId: 'st-jude', patientId: 'P-TEMP-003', tempPatientId: 'TEMP-2026-003', isTemporary: true, patientName: 'Kwesi (Partial Name)', mrn: 'TEMP-2026-003', healthId: 'PENDING-VERIFICATION', identityRef: 'Temporary Emergency ID', idNumber: 'TEMP-2026-003', verificationMethod: 'Emergency Rapid Intake', idType: 'Temporary Emergency Record', verificationStatus: 'Pending Verification', status: 'Pending Verification', verifiedBy: 'Unassigned', dateVerified: 'Pending', notes: 'Pediatric emergency arrival with school nurse. Full parent verification pending.' },

    // Metro General (4)
    { id: 'ID-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', healthId: 'MID-GH-920101', identityRef: 'GHA-301928471-8', idNumber: 'GHA-301928471-8', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Kofi Annan (REC-022)', dateVerified: `${past7Days} 08:35 AM`, notes: 'National ID verified during emergency check-in.' },
    { id: 'ID-202', facilityId: 'metro-gen', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', healthId: 'MID-GH-920102', identityRef: 'GHA-491029381-0', idNumber: 'GHA-491029381-0', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Kofi Annan (REC-022)', dateVerified: `${past3Days} 09:20 AM`, notes: 'Verified against Medicare policy documentation.' },
    { id: 'ID-203', facilityId: 'metro-gen', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', healthId: 'MID-GH-920106', identityRef: 'DL-IL-9182031-G', idNumber: 'DL-IL-9182031-G', verificationMethod: 'Driver\'s License (Visual Check)', idType: 'Driver\'s License', verificationStatus: 'Pending Verification', status: 'Pending Verification', verifiedBy: 'Unassigned', dateVerified: 'Pending', notes: 'Pending primary photo ID scanning at front reception.' },
    { id: 'ID-204', facilityId: 'metro-gen', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', healthId: 'MID-GH-920107', identityRef: 'GHA-109384719-2', idNumber: 'GHA-109384719-2', verificationMethod: 'National Passport (Physical Inspection)', idType: 'Passport', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Kofi Annan (REC-022)', dateVerified: `${today} 09:05 AM`, notes: 'International residency verification completed.' },

    // Highland Clinic (4)
    { id: 'ID-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', healthId: 'MID-GH-730101', identityRef: 'GHA-601928471-5', idNumber: 'GHA-601928471-5', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Adwoa Mensah (REC-031)', dateVerified: `${past7Days} 08:50 AM`, notes: 'Ghana Card scanned and registered on Highland system.' },
    { id: 'ID-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', healthId: 'MID-GH-730102', identityRef: 'GHA-718293019-3', idNumber: 'GHA-718293019-3', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Adwoa Mensah (REC-031)', dateVerified: `${past3Days} 10:20 AM`, notes: 'Maternity admission identity clearance completed.' },
    { id: 'ID-303', facilityId: 'highland', patientId: 'P-30104', patientName: 'Maya Patel', mrn: 'MRN-30104', healthId: 'MID-GH-730104', identityRef: 'GHA-930415829-1', idNumber: 'GHA-930415829-1', verificationMethod: 'State Identification Card', idType: 'State Identification Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Adwoa Mensah (REC-031)', dateVerified: `${yesterday} 01:25 PM`, notes: 'State photo card validated against electronic profile.' },
    { id: 'ID-304', facilityId: 'highland', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', healthId: 'MID-GH-730105', identityRef: 'GHA-140293847-6', idNumber: 'GHA-140293847-6', verificationMethod: 'Ghana Card (Biometric NIR)', idType: 'Ghana Card', verificationStatus: 'Verified', status: 'Verified', verifiedBy: 'Adwoa Mensah (REC-031)', dateVerified: `${today} 08:20 AM`, notes: 'Biometric verification confirmed at check-in kiosk.' }
  ];

  // 14b. Potential Duplicate Records (>= 2 per facility)
  const duplicateRecords = [
    // St. Jude (2)
    {
      id: 'DUP-101',
      facilityId: 'st-jude',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      mrn: 'MRN-10294',
      healthId: 'MID-GH-829410',
      duplicateWith: 'Marcus V. Vance (MRN-10992)',
      conflictingName: 'Marcus V. Vance',
      conflictingMrn: 'MRN-10992',
      riskScore: '98% Match (High Confidence)',
      matchMetric: '98% Match (High Confidence)',
      method: 'Automated Phonetic & NIR Hash Match',
      conflictingParameters: 'Identical DOB, phone and Ghana Card checksum',
      detectionDate: `${past3Days}`,
      notes: 'Identical contact phone and matching Ghana Card NIR hash',
      status: 'Pending Review',
      patientA: {
        name: 'Marcus Vance',
        mrn: 'MRN-10294',
        healthId: 'MID-GH-829410',
        dob: '1985-04-12',
        gender: 'Male',
        phone: '+1 (312) 555-0143',
        address: '14 Ridge Road, Cantonments, Accra',
        ghanaCard: 'GHA-718294012-3',
        emergencyContact: 'Sarah Vance (Spouse) • +1 (312) 555-0144',
        regDate: '2024-03-15'
      },
      patientB: {
        name: 'Marcus V. Vance',
        mrn: 'MRN-10992',
        healthId: 'MID-GH-829419',
        dob: '1985-04-12',
        gender: 'Male',
        phone: '+1 (312) 555-0143',
        address: '14 Ridge Rd, Cantonments, Accra',
        ghanaCard: 'GHA-718294012-3',
        emergencyContact: 'Sarah Vance (Wife) • +1 (312) 555-0144',
        regDate: '2026-11-18'
      }
    },
    {
      id: 'DUP-102',
      facilityId: 'st-jude',
      patientId: 'P-10550',
      patientName: 'Amara Okafor',
      mrn: 'MRN-10550',
      healthId: 'MID-GH-829413',
      duplicateWith: 'Amarachi Okafor (MRN-10884)',
      conflictingName: 'Amarachi Okafor',
      conflictingMrn: 'MRN-10884',
      riskScore: '92% Match (High Confidence)',
      matchMetric: '92% Match (High Confidence)',
      method: 'Demographic Similarity Check',
      conflictingParameters: 'Matching date of birth and emergency contact',
      detectionDate: `${yesterday}`,
      notes: 'Possible duplicate created during emergency triage',
      status: 'Pending Review',
      patientA: {
        name: 'Amara Okafor',
        mrn: 'MRN-10550',
        healthId: 'MID-GH-829413',
        dob: '1992-09-24',
        gender: 'Female',
        phone: '+1 (312) 555-0182',
        address: '28 Independence Ave, Accra',
        ghanaCard: 'GHA-829104819-5',
        emergencyContact: 'Chinedu Okafor (Father) • +1 (312) 555-3820',
        regDate: '2025-01-10'
      },
      patientB: {
        name: 'Amarachi Okafor',
        mrn: 'MRN-10884',
        healthId: 'MID-GH-829420',
        dob: '1992-09-24',
        gender: 'Female',
        phone: '+1 (312) 555-0182',
        address: '28 Independence Avenue, Accra',
        ghanaCard: 'Pending Verification',
        emergencyContact: 'Chinedu Okafor (Father) • +1 (312) 555-3820',
        regDate: '2026-11-19'
      }
    },

    // Metro General (2)
    {
      id: 'DUP-201',
      facilityId: 'metro-gen',
      patientId: 'P-20101',
      patientName: 'Daniel Thompson',
      mrn: 'MRN-20101',
      healthId: 'MID-GH-920101',
      duplicateWith: 'Dan Thompson (MRN-20981)',
      conflictingName: 'Dan Thompson',
      conflictingMrn: 'MRN-20981',
      riskScore: '95% Match (High Confidence)',
      matchMetric: '95% Match (High Confidence)',
      method: 'Phonetic Name & Ghana Card Match',
      conflictingParameters: 'Identical Ghana Card number and residential address',
      detectionDate: `${past3Days}`,
      notes: 'Trauma admission registered under nickname',
      status: 'Pending Review',
      patientA: {
        name: 'Daniel Thompson',
        mrn: 'MRN-20101',
        healthId: 'MID-GH-920101',
        dob: '1979-11-04',
        gender: 'Male',
        phone: '+1 (312) 555-4421',
        address: '45 Ringway Estate, Osu, Accra',
        ghanaCard: 'GHA-301928471-8',
        emergencyContact: 'Grace Thompson (Spouse) • +1 (312) 555-4422',
        regDate: '2024-07-22'
      },
      patientB: {
        name: 'Dan Thompson',
        mrn: 'MRN-20981',
        healthId: 'MID-GH-920110',
        dob: '1979-11-04',
        gender: 'Male',
        phone: '+1 (312) 555-4421',
        address: '45 Ringway Est, Osu, Accra',
        ghanaCard: 'GHA-301928471-8',
        emergencyContact: 'Grace Thompson (Wife) • +1 (312) 555-4422',
        regDate: '2026-11-17'
      }
    },
    {
      id: 'DUP-202',
      facilityId: 'metro-gen',
      patientId: 'P-20103',
      patientName: 'James Anderson',
      mrn: 'MRN-20103',
      healthId: 'MID-GH-920103',
      duplicateWith: 'James E. Anderson (MRN-20982)',
      conflictingName: 'James E. Anderson',
      conflictingMrn: 'MRN-20982',
      riskScore: '90% Match (High Confidence)',
      matchMetric: '90% Match (High Confidence)',
      method: 'Biometric Checksum Match',
      conflictingParameters: 'Identical DOB and matching mobile contact',
      detectionDate: `${today}`,
      notes: 'Emergency registration with middle initial',
      status: 'Pending Review',
      patientA: {
        name: 'James Anderson',
        mrn: 'MRN-20103',
        healthId: 'MID-GH-920103',
        dob: '1968-07-19',
        gender: 'Male',
        phone: '+1 (312) 555-6619',
        address: '10 Airport Residential Area, Accra',
        ghanaCard: 'GHA-910283741-2',
        emergencyContact: 'Mary Anderson (Spouse) • +1 (312) 555-6620',
        regDate: '2023-10-11'
      },
      patientB: {
        name: 'James E. Anderson',
        mrn: 'MRN-20982',
        healthId: 'MID-GH-920111',
        dob: '1968-07-19',
        gender: 'Male',
        phone: '+1 (312) 555-6619',
        address: '10 Airport Res Area, Accra',
        ghanaCard: 'Pending Verification',
        emergencyContact: 'Mary Anderson (Wife) • +1 (312) 555-6620',
        regDate: '2026-11-20'
      }
    },

    // Highland Clinic (2)
    {
      id: 'DUP-301',
      facilityId: 'highland',
      patientId: 'P-30101',
      patientName: 'Isaac Quaye',
      mrn: 'MRN-30101',
      healthId: 'MID-GH-730101',
      duplicateWith: 'Isaac N. Quaye (MRN-30911)',
      conflictingName: 'Isaac N. Quaye',
      conflictingMrn: 'MRN-30911',
      riskScore: '96% Match (High Confidence)',
      matchMetric: '96% Match (High Confidence)',
      method: 'National Identity Register Scan',
      conflictingParameters: 'Identical Ghana Card GHA-601928471-5 and DOB',
      detectionDate: `${past7Days}`,
      notes: 'Outpatient card duplicated during network sync',
      status: 'Pending Review',
      patientA: {
        name: 'Isaac Quaye',
        mrn: 'MRN-30101',
        healthId: 'MID-GH-730101',
        dob: '1974-03-30',
        gender: 'Male',
        phone: '+1 (312) 555-8831',
        address: '88 Haatso Road, Accra',
        ghanaCard: 'GHA-601928471-5',
        emergencyContact: 'Eunice Quaye (Sister) • +1 (312) 555-8832',
        regDate: '2024-05-18'
      },
      patientB: {
        name: 'Isaac N. Quaye',
        mrn: 'MRN-30911',
        healthId: 'MID-GH-730112',
        dob: '1974-03-30',
        gender: 'Male',
        phone: '+1 (312) 555-8831',
        address: '88 Haatso Rd, Accra',
        ghanaCard: 'GHA-601928471-5',
        emergencyContact: 'Eunice Quaye (Sister) • +1 (312) 555-8832',
        regDate: '2026-11-13'
      }
    },
    {
      id: 'DUP-302',
      facilityId: 'highland',
      patientId: 'P-30102',
      patientName: 'Abena Appiah',
      mrn: 'MRN-30102',
      healthId: 'MID-GH-730102',
      duplicateWith: 'Abena A. Appiah (MRN-30912)',
      conflictingName: 'Abena A. Appiah',
      conflictingMrn: 'MRN-30912',
      riskScore: '93% Match (High Confidence)',
      matchMetric: '93% Match (High Confidence)',
      method: 'Maternity Intake Index Cross-Match',
      conflictingParameters: 'Identical DOB, phone and NHIS registration',
      detectionDate: `${past3Days}`,
      notes: 'Prenatal registration record match',
      status: 'Pending Review',
      patientA: {
        name: 'Abena Appiah',
        mrn: 'MRN-30102',
        healthId: 'MID-GH-730102',
        dob: '1995-12-08',
        gender: 'Female',
        phone: '+1 (312) 555-9944',
        address: '12 Dzorwulu Crescent, Accra',
        ghanaCard: 'GHA-718293019-3',
        emergencyContact: 'Kojo Appiah (Husband) • +1 (312) 555-9945',
        regDate: '2025-08-01'
      },
      patientB: {
        name: 'Abena A. Appiah',
        mrn: 'MRN-30912',
        healthId: 'MID-GH-730113',
        dob: '1995-12-08',
        gender: 'Female',
        phone: '+1 (312) 555-9944',
        address: '12 Dzorwulu Cres, Accra',
        ghanaCard: 'Pending Verification',
        emergencyContact: 'Kojo Appiah (Spouse) • +1 (312) 555-9945',
        regDate: '2026-11-17'
      }
    }
  ];

  // 14c. Merge Requests (>= 2 per facility)
  const mergeRequests = [
    // St. Jude (2)
    {
      id: 'MRG-2026-101',
      facilityId: 'st-jude',
      sourceDuplicate: 'Marcus V. Vance (MRN-10992)',
      targetMaster: 'Marcus Vance (MRN-10294)',
      submittedBy: 'Olivia Carter (REC-014)',
      submissionDate: `${yesterday} 02:30 PM`,
      reason: 'Duplicate created during emergency weekend admission with abbreviated middle initial.',
      status: 'Pending Supervisor Sign-off',
      notes: 'Awaiting Clinical Records Supervisor review & Master Patient Index unification.'
    },
    {
      id: 'MRG-2026-102',
      facilityId: 'st-jude',
      sourceDuplicate: 'Amarachi Okafor (MRN-10884)',
      targetMaster: 'Amara Okafor (MRN-10550)',
      submittedBy: 'Olivia Carter (REC-014)',
      submissionDate: `${today} 09:15 AM`,
      reason: 'Rapid triage duplicate intake; matching Ghana Card NIR hash confirmed.',
      status: 'Pending Supervisor Sign-off',
      notes: 'Requires clinical supervisor authorization to merge encounter histories.'
    },

    // Metro General (2)
    {
      id: 'MRG-2026-201',
      facilityId: 'metro-gen',
      sourceDuplicate: 'Dan Thompson (MRN-20981)',
      targetMaster: 'Daniel Thompson (MRN-20101)',
      submittedBy: 'Kofi Annan (REC-022)',
      submissionDate: `${past3Days} 04:10 PM`,
      reason: 'Trauma intake entered under nickname; identical national ID verified.',
      status: 'Pending Supervisor Sign-off',
      notes: 'Demographic match confirmed. Encounter records pending consolidation.'
    },
    {
      id: 'MRG-2026-202',
      facilityId: 'metro-gen',
      sourceDuplicate: 'James E. Anderson (MRN-20982)',
      targetMaster: 'James Anderson (MRN-20103)',
      submittedBy: 'Kofi Annan (REC-022)',
      submissionDate: `${today} 10:05 AM`,
      reason: 'Middle initial record conflict; verified primary contact number matches.',
      status: 'Pending Supervisor Sign-off',
      notes: 'Sent to Records Supervisor for digital archive synchronization.'
    },

    // Highland Clinic (2)
    {
      id: 'MRG-2026-301',
      facilityId: 'highland',
      sourceDuplicate: 'Isaac N. Quaye (MRN-30911)',
      targetMaster: 'Isaac Quaye (MRN-30101)',
      submittedBy: 'Adwoa Mensah (REC-031)',
      submissionDate: `${past7Days} 11:20 AM`,
      reason: 'Offline sync created secondary MRN; Ghana Card biometric hash identical.',
      status: 'Pending Supervisor Sign-off',
      notes: 'Highland Records Governance team notified for final authorization.'
    },
    {
      id: 'MRG-2026-302',
      facilityId: 'highland',
      sourceDuplicate: 'Abena A. Appiah (MRN-30912)',
      targetMaster: 'Abena Appiah (MRN-30102)',
      submittedBy: 'Adwoa Mensah (REC-031)',
      submissionDate: `${yesterday} 03:45 PM`,
      reason: 'Prenatal registration duplicated by maternity intake desk.',
      status: 'Pending Supervisor Sign-off',
      notes: 'Supervisor review scheduled for morning records audit.'
    }
  ];

  // 15. Consent Records (>= 4 per facility, total >= 12)
  const consentRecords = [
    // St. Jude (Digital Consent Link + Legacy Paper Records covering all required statuses)
    { id: 'CSL-2026-001', requestRef: 'CSL-2026-001', isDigitalLink: true, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', consentType: 'Admission & General Treatment Consent', type: 'Admission & General Treatment Consent', consentPurpose: 'Inpatient cardiac admission & treatment authorization', relatedService: 'Cardiac Inpatient Admission (ADM-101)', permittedCategories: ['Demographics & Contact', 'Appointment & Visit Coordination', 'Billing & Administrative'], deliveryMethod: 'SMS', recipientContact: '+1 (312) 555-7482', sentAt: `${today} 08:12 AM`, acceptedAt: null, status: 'Pending Acceptance', consentStatus: 'Pending Acceptance', documentStatus: 'Digital Link Sent (Awaiting Patient)', signedDate: 'Pending Patient Acceptance', dateRequested: `${today}`, dateReceived: 'Pending', expiryDate: '2026-12-31', witness: 'Sent by Olivia Carter (REC-014)', documentRef: 'CSL-2026-001 (Digital Link)', docRef: 'CSL-2026-001 (Digital Link)', resendCount: 0, simulatedLinkUrl: 'https://consent.medora.demo/verify/CSL-2026-001' },
    { id: 'CSL-2026-002', requestRef: 'CSL-2026-002', isDigitalLink: true, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', consentType: 'General Healthcare Treatment Consent', type: 'General Healthcare Treatment Consent', consentPurpose: 'Outpatient & inpatient care coordination at St. Jude Medical Center', relatedService: 'Cardiology & General Medicine Care', permittedCategories: ['Demographics & Contact', 'Appointment & Visit Coordination', 'Billing & Administrative', 'Lab & Imaging Tracking'], deliveryMethod: 'Email', recipientContact: 'marcus.vance@example.com', sentAt: `${past7Days} 09:20 AM`, acceptedAt: `${past7Days} 09:27 AM`, status: 'Accepted', consentStatus: 'Accepted', documentStatus: 'Digitally Accepted by Patient', signedDate: `${past7Days}`, dateRequested: `${past7Days}`, dateReceived: `${past7Days}`, expiryDate: '2027-01-10', witness: 'Digital Patient Authentication', documentRef: 'CSL-2026-002 (Digital Accepted)', docRef: 'CSL-2026-002 (Digital Accepted)', resendCount: 0, simulatedLinkUrl: 'https://consent.medora.demo/verify/CSL-2026-002' },
    { id: 'CSL-2026-003', requestRef: 'CSL-2026-003', isDigitalLink: true, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10550', patientName: 'Amara Okafor', mrn: 'MRN-10550', consentType: 'Care Coordination Data Access Consent', type: 'Care Coordination Data Access Consent', consentPurpose: 'Outpatient laboratory & follow-up reminder coordination', relatedService: 'Laboratory & Outpatient Follow-up', permittedCategories: ['Appointment & Visit Coordination', 'Lab & Imaging Tracking'], deliveryMethod: 'SMS', recipientContact: '+1 (312) 555-3819', sentAt: `${yesterday} 11:10 AM`, acceptedAt: null, declinedAt: `${yesterday} 11:34 AM`, status: 'Declined', consentStatus: 'Declined', documentStatus: 'Declined by Patient', signedDate: 'Declined', dateRequested: `${yesterday}`, dateReceived: 'Declined', expiryDate: 'N/A', witness: 'Patient Portal Action', documentRef: 'CSL-2026-003 (Declined)', docRef: 'CSL-2026-003 (Declined)', resendCount: 0, simulatedLinkUrl: 'https://consent.medora.demo/verify/CSL-2026-003' },
    { id: 'CSL-2026-004', requestRef: 'CSL-2026-004', isDigitalLink: true, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', consentType: 'Procedure Consent', type: 'Procedure Consent', consentPurpose: 'Orthopedic joint infiltration procedure authorization', relatedService: 'Orthopedic Joint Infiltration', permittedCategories: ['Demographics & Contact', 'Appointment & Visit Coordination'], deliveryMethod: 'Email', recipientContact: 'elena.rostova@example.com', sentAt: `${past7Days} 02:00 PM`, acceptedAt: null, status: 'Expired', consentStatus: 'Expired', documentStatus: 'Link Expired — Resend Required', signedDate: 'Expired', dateRequested: `${past7Days}`, dateReceived: 'Expired', expiryDate: `${yesterday}`, witness: 'Sent by Olivia Carter (REC-014)', documentRef: 'CSL-2026-004 (Expired)', docRef: 'CSL-2026-004 (Expired)', resendCount: 1, simulatedLinkUrl: 'https://consent.medora.demo/verify/CSL-2026-004' },
    { id: 'CSL-2026-005', requestRef: 'CSL-2026-005', isDigitalLink: true, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', consentType: 'Teleconsultation Consent', type: 'Teleconsultation Consent', consentPurpose: 'Remote video follow-up communication', relatedService: 'Cardiology Teleconsultation', permittedCategories: ['Demographics & Contact', 'Appointment & Visit Coordination'], deliveryMethod: 'SMS', recipientContact: '+1 (312) 555-9182', sentAt: `${past5Days} 10:00 AM`, acceptedAt: `${past5Days} 10:08 AM`, revokedAt: `${yesterday} 04:15 PM`, status: 'Revoked', consentStatus: 'Revoked', documentStatus: 'Revoked by Patient', signedDate: `${past5Days}`, dateRequested: `${past5Days}`, dateReceived: `${past5Days}`, expiryDate: 'Revoked', witness: 'Revoked via Patient Account', documentRef: 'CSL-2026-005 (Revoked)', docRef: 'CSL-2026-005 (Revoked)', resendCount: 0, simulatedLinkUrl: 'https://consent.medora.demo/verify/CSL-2026-005' },
    { id: 'CNS-104', requestRef: 'CNS-104', isDigitalLink: true, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10711', patientName: 'Olivia Wilson', mrn: 'MRN-10711', consentType: 'Teleconsultation Consent', type: 'Teleconsultation Consent', consentPurpose: 'Virtual general consultation authorization', relatedService: 'Virtual General Consultation', permittedCategories: ['Demographics & Contact', 'Appointment & Visit Coordination'], deliveryMethod: 'Email', recipientContact: 'olivia.wilson@example.com', sentAt: '2026-03-01 09:00 AM', acceptedAt: '2026-03-01 09:12 AM', status: 'Accepted', consentStatus: 'Accepted', documentStatus: 'Digitally Accepted by Patient', signedDate: '2026-03-01', dateRequested: '2026-02-28', dateReceived: '2026-03-01', expiryDate: '2027-03-01', witness: 'Digital Patient Authentication', documentRef: 'DOC-CNS-104.pdf', docRef: 'DOC-CNS-104.pdf' },
    { id: 'CNS-108', requestRef: 'CNS-108', isDigitalLink: false, facilityId: 'st-jude', relevantFacility: 'St. Jude Medical Center', patientId: 'P-10449', patientName: 'Kwame Asante', mrn: 'MRN-10449', consentType: 'Behavioral & Sensitive Health Consent', type: 'Behavioral & Sensitive Health Consent', consentPurpose: 'Restricted confidentiality directive', status: 'Restricted', consentStatus: 'Restricted', privacyRestricted: true, consentRestricted: true, relatedService: 'Confidential Behavioral Consultation', permittedCategories: ['Demographics Only (Sensitive Categories Masked)'], deliveryMethod: 'In-Person Document', recipientContact: 'On File', sentAt: '2026-03-10 10:00 AM', acceptedAt: '2026-03-12 10:30 AM', signedDate: '2026-03-12', dateRequested: '2026-03-10', dateReceived: '2026-03-12', expiryDate: '2027-03-12', witness: 'Dr. Kwame Asante', documentRef: 'DOC-CNS-108.pdf', docRef: 'DOC-CNS-108.pdf', documentStatus: 'Uploaded & Restricted' },

    // Metro General (4)
    { id: 'CNS-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', consentType: 'Emergency & Trauma Surgical Consent', type: 'Emergency & Trauma Surgical Consent', status: 'Verified Valid', signedDate: `${past7Days}`, dateRequested: `${past7Days}`, dateReceived: `${past7Days}`, expiryDate: '2027-05-15', witness: 'Kofi Annan (REC-022)', documentRef: 'DOC-CNS-201.pdf', docRef: 'DOC-CNS-201.pdf' },
    { id: 'CNS-202', facilityId: 'metro-gen', patientId: 'P-20103', patientName: 'James Anderson', mrn: 'MRN-20103', consentType: 'Intensive Care Admission Consent', type: 'Intensive Care Admission Consent', status: 'Verified Valid', signedDate: `${yesterday}`, dateRequested: `${past3Days}`, dateReceived: `${yesterday}`, expiryDate: '2027-11-19', witness: 'Kofi Annan (REC-022)', documentRef: 'DOC-CNS-202.pdf', docRef: 'DOC-CNS-202.pdf' },
    { id: 'CNS-203', facilityId: 'metro-gen', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', consentType: 'General Treatment Consent', type: 'General Treatment Consent', status: 'Pending Signature', signedDate: 'Pending', dateRequested: `${today}`, dateReceived: 'Pending', expiryDate: '2027-11-20', witness: 'Unassigned', documentRef: 'Pending Signature', docRef: 'Pending Signature' },
    { id: 'CNS-204', facilityId: 'metro-gen', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', consentType: 'Telehealth & Digital Record Consent', type: 'Telehealth & Digital Record Consent', status: 'Verified Valid', signedDate: `${today}`, dateRequested: `${yesterday}`, dateReceived: `${today}`, expiryDate: '2027-11-20', witness: 'Kofi Annan (REC-022)', documentRef: 'DOC-CNS-204.pdf', docRef: 'DOC-CNS-204.pdf' },

    // Highland Clinic (4)
    { id: 'CNS-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', consentType: 'Chronic Care Program Consent', type: 'Chronic Care Program Consent', status: 'Verified Valid', signedDate: '2025-12-05', dateRequested: '2025-12-01', dateReceived: '2025-12-05', expiryDate: '2026-12-05', witness: 'Adwoa Mensah (REC-031)', documentRef: 'DOC-CNS-301.pdf', docRef: 'DOC-CNS-301.pdf' },
    { id: 'CNS-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', consentType: 'Obstetric Ultrasound & Prenatal Care Consent', type: 'Obstetric Ultrasound & Prenatal Care Consent', status: 'Verified Valid', signedDate: '2026-02-01', dateRequested: '2026-01-28', dateReceived: '2026-02-01', expiryDate: '2026-12-31', witness: 'Adwoa Mensah (REC-031)', documentRef: 'DOC-CNS-302.pdf', docRef: 'DOC-CNS-302.pdf' },
    { id: 'CNS-303', facilityId: 'highland', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', consentType: 'General Outpatient Treatment Consent', type: 'General Outpatient Treatment Consent', status: 'Verified Valid', signedDate: `${today}`, dateRequested: `${yesterday}`, dateReceived: `${today}`, expiryDate: '2027-11-20', witness: 'Adwoa Mensah (REC-031)', documentRef: 'DOC-CNS-303.pdf', docRef: 'DOC-CNS-303.pdf' },
    { id: 'CNS-304', facilityId: 'highland', patientId: 'P-30108', patientName: 'Selina Arthur', mrn: 'MRN-30108', consentType: 'Ophthalmic Diagnostic Dilation Consent', type: 'Ophthalmic Diagnostic Dilation Consent', status: 'Pending Signature', signedDate: 'Pending', dateRequested: `${today}`, dateReceived: 'Pending', expiryDate: '2027-11-20', witness: 'Unassigned', documentRef: 'Pending Signature', docRef: 'Pending Signature' }
  ];

  // 16. Guardian Management (>= 3 per facility, total >= 9)
  const guardians = [
    // St. Jude (3)
    { id: 'GRD-101', facilityId: 'st-jude', patientId: 'P-10711', linkedPatientId: 'P-10711', patientName: 'Olivia Wilson', linkedPatientName: 'Olivia Wilson', mrn: 'MRN-10711', guardianName: 'Patricia Wilson', name: 'Patricia Wilson', relationship: 'Mother', phone: '+1 (312) 555-6392', email: 'patricia.wilson@example.com', nationalId: 'GHA-718294012-3', legalDocType: 'Parental Verification', docVerification: 'Verified (National ID & Proof of Guardianship)', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-101-ParentalProof.pdf', verifiedBy: 'Olivia Carter (REC-014)', address: 'Accra, Ghana' },
    { id: 'GRD-102', facilityId: 'st-jude', patientId: 'P-10602', linkedPatientId: 'P-10602', patientName: 'Ethan Brooks', linkedPatientName: 'Ethan Brooks', mrn: 'MRN-10602', guardianName: 'Sarah Brooks', name: 'Sarah Brooks', relationship: 'Spouse & Power of Attorney', phone: '+1 (312) 555-7483', email: 'sarah.brooks@example.com', nationalId: 'GHA-829104821-4', legalDocType: 'Medical Power of Attorney', docVerification: 'Verified (National ID & Legal Certification)', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-102-PowerOfAttorney.pdf', verifiedBy: 'Olivia Carter (REC-014)', address: 'Accra, Ghana' },
    { id: 'GRD-103', facilityId: 'st-jude', patientId: 'P-10550', linkedPatientId: 'P-10550', patientName: 'Amara Okafor', linkedPatientName: 'Amara Okafor', mrn: 'MRN-10550', guardianName: 'Chinedu Okafor', name: 'Chinedu Okafor', relationship: 'Father', phone: '+1 (312) 555-3820', email: 'chinedu.okafor@example.com', nationalId: 'GHA-938210948-5', legalDocType: 'Emergency Designee Form', docVerification: 'Pending Document Verification', status: 'Pending Verification', idStatus: 'Pending', documentRef: 'DOC-GRD-103-EmergencyDesigneeProof.pdf', verifiedBy: null, address: 'Accra, Ghana' },

    // Metro General (3)
    { id: 'GRD-201', facilityId: 'metro-gen', patientId: 'P-20103', linkedPatientId: 'P-20103', patientName: 'James Anderson', linkedPatientName: 'James Anderson', mrn: 'MRN-20103', guardianName: 'Laura Anderson', name: 'Laura Anderson', relationship: 'Sister / Emergency Proxy', phone: '+1 (312) 555-5820', email: 'laura.anderson@example.com', nationalId: 'GHA-629104821-1', legalDocType: 'Emergency Triage Representation', docVerification: 'Verified Valid', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-201-Proxy.pdf', verifiedBy: 'Kofi Annan (REC-022)', address: 'Kumasi, Ghana' },
    { id: 'GRD-202', facilityId: 'metro-gen', patientId: 'P-20104', linkedPatientId: 'P-20104', patientName: 'Emma Williams', linkedPatientName: 'Emma Williams', mrn: 'MRN-20104', guardianName: 'Robert Williams', name: 'Robert Williams', relationship: 'Father', phone: '+1 (312) 555-7193', email: 'robert.williams@example.com', nationalId: 'GHA-519284729-2', legalDocType: 'Next of Kin Authorization', docVerification: 'Verified Valid', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-202-KinAuth.pdf', verifiedBy: 'Kofi Annan (REC-022)', address: 'Kumasi, Ghana' },
    { id: 'GRD-203', facilityId: 'metro-gen', patientId: 'P-20108', linkedPatientId: 'P-20108', patientName: 'Chloe Bennett', linkedPatientName: 'Chloe Bennett', mrn: 'MRN-20108', guardianName: 'Linda Bennett', name: 'Linda Bennett', relationship: 'Mother', phone: '+1 (312) 555-2941', email: 'linda.bennett@example.com', nationalId: 'GHA-491827401-8', legalDocType: 'Parental Consent Form', docVerification: 'Verified Valid', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-203-Parental.pdf', verifiedBy: 'Kofi Annan (REC-022)', address: 'Kumasi, Ghana' },

    // Highland Clinic (3)
    { id: 'GRD-301', facilityId: 'highland', patientId: 'P-30102', linkedPatientId: 'P-30102', patientName: 'Abena Appiah', linkedPatientName: 'Abena Appiah', mrn: 'MRN-30102', guardianName: 'Kojo Appiah', name: 'Kojo Appiah', relationship: 'Spouse / Delivery Support Partner', phone: '+1 (847) 555-7183', email: 'kojo.appiah@example.com', nationalId: 'GHA-391820491-9', legalDocType: 'Maternity Companion Authorization', docVerification: 'Verified Valid', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-301-Maternity.pdf', verifiedBy: 'Adwoa Mensah (REC-031)', address: 'Takoradi, Ghana' },
    { id: 'GRD-302', facilityId: 'highland', patientId: 'P-30107', linkedPatientId: 'P-30107', patientName: 'Benjamin Hayes', linkedPatientName: 'Benjamin Hayes', mrn: 'MRN-30107', guardianName: 'Evelyn Hayes', name: 'Evelyn Hayes', relationship: 'Daughter / Designated Caregiver', phone: '+1 (847) 555-3621', email: 'evelyn.hayes@example.com', nationalId: 'GHA-284910294-0', legalDocType: 'Caregiver Representation Slip', docVerification: 'Verified Valid', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-302-Caregiver.pdf', verifiedBy: 'Adwoa Mensah (REC-031)', address: 'Takoradi, Ghana' },
    { id: 'GRD-303', facilityId: 'highland', patientId: 'P-30104', linkedPatientId: 'P-30104', patientName: 'Maya Patel', linkedPatientName: 'Maya Patel', mrn: 'MRN-30104', guardianName: 'Aarav Patel', name: 'Aarav Patel', relationship: 'Brother', phone: '+1 (847) 555-9305', email: 'aarav.patel@example.com', nationalId: 'GHA-192840192-1', legalDocType: 'Family Emergency Contact Affidavit', docVerification: 'Verified Valid', status: 'Active & Verified Valid', idStatus: 'Verified', documentRef: 'DOC-GRD-303-Affidavit.pdf', verifiedBy: 'Adwoa Mensah (REC-031)', address: 'Takoradi, Ghana' }
  ];

  // 17. Administrative Documents (>= 5 per facility, total >= 15)
  const administrativeDocuments = [
    // St. Jude (5)
    { id: 'DOC-101', facilityId: 'st-jude', name: 'Registration_Slip_Marcus_Vance.pdf', patientId: 'P-10294', patientName: 'Marcus Vance', type: 'Registration Form', uploadedBy: 'Olivia Carter (REC-014)', uploadDate: `${past7Days} 09:18 AM`, status: 'Archived', size: '142 KB' },
    { id: 'DOC-102', facilityId: 'st-jude', name: 'Insurance_Card_Scan_Elena_Rostova.pdf', patientId: 'P-10382', patientName: 'Elena Rostova', type: 'Insurance Policy Copy', uploadedBy: 'Olivia Carter (REC-014)', uploadDate: `${past7Days} 10:50 AM`, status: 'Archived', size: '215 KB' },
    { id: 'DOC-103', facilityId: 'st-jude', name: 'Referral_Letter_Cardiology_David_Kim.pdf', patientId: 'P-10419', patientName: 'David Kim', type: 'Referral Letter', uploadedBy: 'Olivia Carter (REC-014)', uploadDate: `${past3Days} 11:25 AM`, status: 'Archived', size: '188 KB' },
    { id: 'DOC-104', facilityId: 'st-jude', name: 'Emergency_Intake_Record_Ethan_Brooks.pdf', patientId: 'P-10602', patientName: 'Ethan Brooks', type: 'Emergency Intake Slip', uploadedBy: 'Olivia Carter (REC-014)', uploadDate: `${today} 07:50 AM`, status: 'Pending Review', size: '310 KB' },
    { id: 'DOC-105', facilityId: 'st-jude', name: 'Cashier_Receipt_INV-101_Samuel_Mensah.pdf', patientId: 'P-10822', patientName: 'Samuel Mensah', type: 'Cashier Receipt', uploadedBy: 'Olivia Carter (REC-014)', uploadDate: `${today} 08:35 AM`, status: 'Archived', size: '94 KB' },

    // Metro General (5)
    { id: 'DOC-201', facilityId: 'metro-gen', name: 'Trauma_Admit_Slip_James_Anderson.pdf', patientId: 'P-20103', patientName: 'James Anderson', type: 'Admit Order Slip', uploadedBy: 'Kofi Annan (REC-022)', uploadDate: `${yesterday} 10:35 AM`, status: 'Archived', size: '260 KB' },
    { id: 'DOC-202', facilityId: 'metro-gen', name: 'Registration_Slip_Daniel_Thompson.pdf', patientId: 'P-20101', patientName: 'Daniel Thompson', type: 'Registration Form', uploadedBy: 'Kofi Annan (REC-022)', uploadDate: `${past7Days} 08:35 AM`, status: 'Archived', size: '150 KB' },
    { id: 'DOC-203', facilityId: 'metro-gen', name: 'Insurance_Verification_Sophia_Mitchell.pdf', patientId: 'P-20102', patientName: 'Sophia Mitchell', type: 'Insurance Policy Copy', uploadedBy: 'Kofi Annan (REC-022)', uploadDate: `${past3Days} 09:25 AM`, status: 'Archived', size: '190 KB' },
    { id: 'DOC-204', facilityId: 'metro-gen', name: 'Referral_Intake_Rachel_Green.pdf', patientId: 'P-20106', patientName: 'Rachel Green', type: 'Referral Letter', uploadedBy: 'Kofi Annan (REC-022)', uploadDate: `${today} 08:40 AM`, status: 'Pending Review', size: '175 KB' },
    { id: 'DOC-205', facilityId: 'metro-gen', name: 'Billing_Summary_Kofi_Mensah_Bonsu.pdf', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', type: 'Billing Statement', uploadedBy: 'Kofi Annan (REC-022)', uploadDate: `${today} 09:05 AM`, status: 'Archived', size: '110 KB' },

    // Highland Clinic (5)
    { id: 'DOC-301', facilityId: 'highland', name: 'Registration_Slip_Isaac_Quaye.pdf', patientId: 'P-30101', patientName: 'Isaac Quaye', type: 'Registration Form', uploadedBy: 'Adwoa Mensah (REC-031)', uploadDate: `${past7Days} 08:50 AM`, status: 'Archived', size: '145 KB' },
    { id: 'DOC-302', facilityId: 'highland', name: 'Maternity_Intake_Packet_Abena_Appiah.pdf', patientId: 'P-30102', patientName: 'Abena Appiah', type: 'Maternity Record', uploadedBy: 'Adwoa Mensah (REC-031)', uploadDate: `${past3Days} 10:25 AM`, status: 'Archived', size: '320 KB' },
    { id: 'DOC-303', facilityId: 'highland', name: 'Chronic_Care_Agreement_Liam_OConnor.pdf', patientId: 'P-30103', patientName: 'Liam O\'Connor', type: 'Care Program Agreement', uploadedBy: 'Adwoa Mensah (REC-031)', uploadDate: `${yesterday} 09:10 AM`, status: 'Archived', size: '165 KB' },
    { id: 'DOC-304', facilityId: 'highland', name: 'Identity_Verification_Joshua_Davies.pdf', patientId: 'P-30105', patientName: 'Joshua Davies', type: 'Identity Document Copy', uploadedBy: 'Adwoa Mensah (REC-031)', uploadDate: `${today} 08:25 AM`, status: 'Archived', size: '205 KB' },
    { id: 'DOC-305', facilityId: 'highland', name: 'Outpatient_Service_Receipt_Fatimah_Zahra.pdf', patientId: 'P-30106', patientName: 'Fatimah Zahra', type: 'Cashier Receipt', uploadedBy: 'Adwoa Mensah (REC-031)', uploadDate: `${today} 08:45 AM`, status: 'Archived', size: '98 KB' }
  ];

  // 18. Legacy Record Scanning (>= 4 per facility, total >= 12)
  const legacyScans = [
    // St. Jude (4)
    {
      id: 'SCN-101',
      facilityId: 'st-jude',
      fileNumber: 'ARC-2018-0924',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      mrn: 'MRN-10294',
      documentCategory: 'Historical Outpatient Paper Chart (2018–2021)',
      category: 'Historical Outpatient Paper Chart',
      pagesScanned: 18,
      scannedBy: 'Olivia Carter (REC-014)',
      scanDate: `${past7Days} 02:15 PM`,
      uploadDate: `${past7Days} 02:15 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed (Clear 300 DPI)',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
      extractedDraft: 'ST. JUDE MEDICAL CENTER — OUTPATIENT RECORD (2018–2021)\nPATIENT: Marcus Vance | MRN: MRN-10294 | DOB: 12-APR-1968 | GENDER: MALE\nCONTACT: +1 (312) 555-2194 | ARCHIVE REF: STJ-HIST-10294\nDIAGNOSIS SUMMARY: Essential Hypertension, Hyperlipidemia, mild exertional angina.\nMEDICATIONS NOTED: Amlodipine 5mg OD, Atorvastatin 20mg OD.\nPHYSICAL RECORD NOTES: 18 folios digitized from Main Medical Records Basement Archive Room 4.\nVERIFICATION: Original physician signature and institutional rubber seal verified at intake desk.'
    },
    {
      id: 'SCN-102',
      facilityId: 'st-jude',
      fileNumber: 'ARC-2019-1102',
      patientId: 'P-10602',
      patientName: 'Ethan Brooks',
      mrn: 'MRN-10602',
      documentCategory: 'Previous Inpatient Discharge Summary',
      category: 'Previous Inpatient Discharge Summary',
      pagesScanned: 8,
      scannedBy: 'Olivia Carter (REC-014)',
      scanDate: `${past3Days} 03:40 PM`,
      uploadDate: `${past3Days} 03:40 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 9b2d3e4f1a5c6e7d8b9a0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f',
      extractedDraft: 'INPATIENT DISCHARGE SUMMARY & EPISODE ARCHIVE\nPATIENT: Ethan Brooks | MRN: MRN-10602 | DOB: 05-JUL-1979 | ADMISSION: 14-MAR-2019\nDISCHARGE: 22-MAR-2019 | ATTENDING PHYSICIAN: Dr. Sarah Bennett | WARD: St. Jude Ward 2\nADMISSION DIAGNOSIS: Acute exacerbation of severe bronchitis.\nCOURSE IN HOSPITAL: IV bronchodilators, oxygen therapy, prophylactic antibiotics.\nDISCHARGE INSTRUCTIONS: Home nebulization completed, patient mobilized safely.\nARCHIVE STATUS: Physical file retired to archival microfilm; paper record digitised.'
    },
    {
      id: 'SCN-103',
      facilityId: 'st-jude',
      fileNumber: 'ARC-2022-0481',
      patientId: 'P-10419',
      patientName: 'David Kim',
      mrn: 'MRN-10419',
      documentCategory: 'Paper ECG Tracing Strips',
      category: 'Paper ECG Tracing Strips',
      pagesScanned: 4,
      scannedBy: 'Olivia Carter (REC-014)',
      scanDate: `${yesterday} 11:30 AM`,
      uploadDate: `${yesterday} 11:30 AM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b',
      extractedDraft: 'CLINICAL ELECTROCARDIOLOGY ARCHIVE — 12-LEAD PAPER TRACING RECORD\nPATIENT: David Kim | MRN: MRN-10419 | DATE: 23-AUG-2022 | SPEED: 25 mm/s | 10 mm/mV\nHEART RATE: 74 BPM | PR INTERVAL: 156 ms | QRS: 86 ms | QT/QTc: 382/418 ms\nINTERPRETATION: Regular rhythm, normal P-wave morphology, no significant ST elevation.\nARCHIVE LOCATION: Cardiology Archive Box #C-12. Thermal paper strip scanned at 600 DPI.'
    },
    {
      id: 'SCN-104',
      facilityId: 'st-jude',
      fileNumber: 'ARC-2023-0715',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      mrn: 'MRN-10822',
      documentCategory: 'Historical Immunization & Health Booklet',
      category: 'Historical Immunization & Health Booklet',
      pagesScanned: 6,
      scannedBy: 'Olivia Carter (REC-014)',
      scanDate: `${today} 09:00 AM`,
      uploadDate: `${today} 09:00 AM`,
      indexingStatus: 'Pending Indexing',
      attachmentStatus: 'Pending Encrypted Attachment',
      qualityCheck: 'Awaiting Metadata Tagging',
      ocrStatus: 'OCR Draft Review Queue',
      isEncrypted: false,
      encryptionAlgorithm: 'None (Unattached Draft)',
      securityHash: 'Pending Encryption',
      extractedDraft: 'MINISTRY OF HEALTH GHANA — CHILD & ADULT IMMUNIZATION PASSPORT\nPATIENT: Samuel Mensah | DOB: 14-FEB-1991 | BOOKLET REF: MOH-IMM-1991-0419\nVACCINATIONS RECORDED: BCG (Birth), OPV 1-3, Pentavalent, Measles-Rubella, Yellow Fever.\nBOOSTERS: Tetanus Toxoid (2018), COVID-19 mRNA (2021).\nHEALTH CENTER STAMP: Greater Accra Metropolitan Health Directorate verified.'
    },

    // Metro General (4)
    {
      id: 'SCN-201',
      facilityId: 'metro-gen',
      fileNumber: 'ARC-MG-2017-0812',
      patientId: 'P-20101',
      patientName: 'Daniel Thompson',
      mrn: 'MRN-20101',
      documentCategory: 'Legacy Surgical Theater Registry',
      category: 'Legacy Surgical Theater Registry',
      pagesScanned: 12,
      scannedBy: 'Kofi Annan (REC-022)',
      scanDate: `${past7Days} 01:20 PM`,
      uploadDate: `${past7Days} 01:20 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d',
      extractedDraft: 'SURGICAL THEATER LOG — ORTHOPEDIC PROCEDURE RECORD\nPATIENT: Daniel Thompson | MRN: MRN-20101 | DATE: 12-AUG-2017\nPROCEDURE: Arthroscopic knee repair | SURGEON: Lead Consultant\nANESTHESIA: Spinal block | IMPLANTS: None | OUTCOME: Uncomplicated, stable transfer.'
    },
    {
      id: 'SCN-202',
      facilityId: 'metro-gen',
      fileNumber: 'ARC-MG-2018-0941',
      patientId: 'P-20102',
      patientName: 'Sophia Mitchell',
      mrn: 'MRN-20102',
      documentCategory: 'Historical Inpatient Bed Chart',
      category: 'Historical Inpatient Bed Chart',
      pagesScanned: 22,
      scannedBy: 'Kofi Annan (REC-022)',
      scanDate: `${past3Days} 04:10 PM`,
      uploadDate: `${past3Days} 04:10 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f',
      extractedDraft: 'INPATIENT OBS & NURSING VITALS CHART\nPATIENT: Sophia Mitchell | MRN: MRN-20102 | WARD: Metro General Female Ward B\nTEMPERATURE, PULSE, BP, SPO2 LOG (14-SEP-2018 to 21-SEP-2018)\nSTAFF NURSE NOTES: Hemodynamically stable, ambulating well, discharged home.'
    },
    {
      id: 'SCN-203',
      facilityId: 'metro-gen',
      fileNumber: 'ARC-MG-2020-0319',
      patientId: 'P-20105',
      patientName: 'Kofi Mensah-Bonsu',
      mrn: 'MRN-20105',
      documentCategory: 'External Diagnostic Paper Packet',
      category: 'External Diagnostic Paper Packet',
      pagesScanned: 9,
      scannedBy: 'Kofi Annan (REC-022)',
      scanDate: `${yesterday} 02:45 PM`,
      uploadDate: `${yesterday} 02:45 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b',
      extractedDraft: 'EXTERNAL DIAGNOSTIC PACKET & RADIOLOGY REPORT ARCHIVE\nPATIENT: Kofi Mensah-Bonsu | MRN: MRN-20105 | DATE: 19-MAR-2020\nCHEST RADIOGRAPH REPORT: Normal cardiothoracic ratio, clear costophrenic angles.\nORIGINATING RADIOLOGY CLINIC: Ridge Diagnostic Imaging Center, Accra.'
    },
    {
      id: 'SCN-204',
      facilityId: 'metro-gen',
      fileNumber: 'ARC-MG-2024-0102',
      patientId: 'P-20107',
      patientName: 'Tariq Al-Mansoor',
      mrn: 'MRN-20107',
      documentCategory: 'National ID / Ghana Card Photocopy',
      category: 'National ID / Ghana Card Photocopy',
      pagesScanned: 5,
      scannedBy: 'Kofi Annan (REC-022)',
      scanDate: `${today} 09:15 AM`,
      uploadDate: `${today} 09:15 AM`,
      indexingStatus: 'Pending Indexing',
      attachmentStatus: 'Pending Encrypted Attachment',
      qualityCheck: 'Awaiting Review',
      ocrStatus: 'OCR Draft Review Queue',
      isEncrypted: false,
      encryptionAlgorithm: 'None (Unattached Draft)',
      securityHash: 'Pending Encryption',
      extractedDraft: 'REPUBLIC OF GHANA — NATIONAL IDENTITY & TRAVEL HEALTH RECORD\nNAME: Tariq Al-Mansoor | NATIONAL ID: GHA-882019482-1 | DOB: 18-NOV-1988\nINTERNATIONAL VACCINATION CERTIFICATE: Yellow fever, meningitis ACWY stamped.'
    },

    // Highland Clinic (4)
    {
      id: 'SCN-301',
      facilityId: 'highland',
      fileNumber: 'ARC-HL-2019-0120',
      patientId: 'P-30101',
      patientName: 'Isaac Quaye',
      mrn: 'MRN-30101',
      documentCategory: 'Historical Outpatient Paper Chart',
      category: 'Historical Outpatient Paper Chart',
      pagesScanned: 7,
      scannedBy: 'Adwoa Mensah (REC-031)',
      scanDate: `${past7Days} 11:00 AM`,
      uploadDate: `${past7Days} 11:00 AM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c',
      extractedDraft: 'HIGHLAND CLINIC — PRIMARY CARE PAPER INDEX CARD (2019)\nPATIENT: Isaac Quaye | MRN: MRN-30101 | DOB: 10-MAY-1972 | GENDER: MALE\nCLINIC ENCOUNTERS: Annual wellness evaluations, seasonal respiratory visits recorded.'
    },
    {
      id: 'SCN-302',
      facilityId: 'highland',
      fileNumber: 'ARC-HL-2021-0419',
      patientId: 'P-30102',
      patientName: 'Abena Appiah',
      mrn: 'MRN-30102',
      documentCategory: 'Historical Outpatient Paper Chart',
      category: 'Historical Outpatient Paper Chart',
      pagesScanned: 14,
      scannedBy: 'Adwoa Mensah (REC-031)',
      scanDate: `${past3Days} 02:30 PM`,
      uploadDate: `${past3Days} 02:30 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d',
      extractedDraft: 'HIGHLAND WOMEN HEALTH — ANTENATAL CLINIC RECORD BOOKLET\nPATIENT: Abena Appiah | MRN: MRN-30102 | ENROLLMENT: 19-APR-2021\nROUTINE ANTENATAL VISITS: Ultrasound dating, hemoglobin checks, iron supplementation.'
    },
    {
      id: 'SCN-303',
      facilityId: 'highland',
      fileNumber: 'ARC-HL-2022-0881',
      patientId: 'P-30103',
      patientName: 'Liam O\'Connor',
      mrn: 'MRN-30103',
      documentCategory: 'External Referral Letter',
      category: 'External Referral Letter',
      pagesScanned: 10,
      scannedBy: 'Adwoa Mensah (REC-031)',
      scanDate: `${yesterday} 01:15 PM`,
      uploadDate: `${yesterday} 01:15 PM`,
      indexingStatus: 'Indexed & Archived',
      attachmentStatus: 'Attached (AES-256 Encrypted)',
      qualityCheck: 'Passed',
      ocrStatus: 'OCR Verified (300 DPI)',
      isEncrypted: true,
      encryptionAlgorithm: 'AES-256-GCM',
      securityHash: 'SHA-256: 0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e',
      extractedDraft: 'SPECIALTY CONSULTATION LETTER & REFERRAL NOTE\nPATIENT: Liam O\'Connor | MRN: MRN-30103 | DATE: 22-AUG-2022\nCONSULTANT: Dr. E. K. Boateng | REASON: Evaluation of chronic musculoskeletal pain.'
    },
    {
      id: 'SCN-304',
      facilityId: 'highland',
      fileNumber: 'ARC-HL-2024-0055',
      patientId: 'P-30107',
      patientName: 'Benjamin Hayes',
      mrn: 'MRN-30107',
      documentCategory: 'Legacy Physical Therapy Log',
      category: 'Legacy Physical Therapy Log',
      pagesScanned: 8,
      scannedBy: 'Adwoa Mensah (REC-031)',
      scanDate: `${today} 09:20 AM`,
      uploadDate: `${today} 09:20 AM`,
      indexingStatus: 'Pending Indexing',
      attachmentStatus: 'Pending Encrypted Attachment',
      qualityCheck: 'Awaiting Metadata Tagging',
      ocrStatus: 'OCR Draft Review Queue',
      isEncrypted: false,
      encryptionAlgorithm: 'None (Unattached Draft)',
      securityHash: 'Pending Encryption',
      extractedDraft: 'PHYSICAL MEDICINE & REHABILITATION LOG SHEET\nPATIENT: Benjamin Hayes | MRN: MRN-30107 | DATE: 12-JAN-2024\nTHERAPY SESSIONS: 8 completed exercises for shoulder mobility restoration.'
    }
  ];

  // 19. Billing & Invoices (>= 5 per facility, total >= 15)
  const invoices = [
    // St. Jude (Outpatient + Inpatient Billing with Configured Admin Rates & Standardized Payment Statuses)
    { id: 'INV-101', facilityId: 'st-jude', billingCategory: 'Outpatient', appointmentId: 'APT-115', encounterId: 'ENC-2026-115', chargeKey: 'APT:APT-115', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', serviceDepartment: 'General Medicine', consultationType: 'In-person Consultation', patientId: 'P-10822', hospitalPatientId: 'ST-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', medoraId: 'MED-PAT-007', billingType: 'OPD Consultation Fee — General Medicine', dateIssued: `${today} 08:30 AM`, invoiceDate: `${today} 08:30 AM`, date: `${today}`, paymentDate: `${today} 08:35 AM`, paymentReference: 'PAY-2026-101', receiptNumber: 'REC-2026-101', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 150.00, paidAmount: 150.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Mobile Money', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', lineItems: [{ code: 'OPD-CON-01', category: 'OPD Consultation Fee', description: 'General Doctor Consultation', qty: 1, unitPrice: 150.00, amount: 150.00 }], paymentHistory: [{ reference: 'PAY-2026-101', receiptNumber: 'REC-2026-101', date: `${today} 08:35 AM`, amount: 150.00, method: 'Mobile Money', status: 'Confirmed', serviceDepartment: 'General Medicine', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-102', facilityId: 'st-jude', billingCategory: 'Outpatient', appointmentId: 'APT-101', encounterId: 'ENC-2026-101', chargeKey: 'APT:APT-101', doctorId: 'DOC-101', doctorName: 'Dr. Sarah Bennett', serviceDepartment: 'General Medicine', consultationType: 'In-person Consultation', patientId: 'P-10294', hospitalPatientId: 'ST-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', medoraId: 'MED-PAT-001', billingType: 'OPD Consultation Fee — General Medicine', dateIssued: `${today} 08:48 AM`, invoiceDate: `${today} 08:48 AM`, date: `${today}`, paymentDate: `${today} 08:50 AM`, paymentReference: 'PAY-2026-102', receiptNumber: 'REC-2026-102', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 150.00, paidAmount: 150.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Card Terminal', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', lineItems: [{ code: 'OPD-CON-01', category: 'OPD Consultation Fee', description: 'General Doctor Consultation', qty: 1, unitPrice: 150.00, amount: 150.00 }], paymentHistory: [{ reference: 'PAY-2026-102', receiptNumber: 'REC-2026-102', date: `${today} 08:50 AM`, amount: 150.00, method: 'Card Terminal', status: 'Confirmed', serviceDepartment: 'General Medicine', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-103', facilityId: 'st-jude', billingCategory: 'Outpatient', appointmentId: 'APT-108', encounterId: 'ENC-2026-108', chargeKey: 'APT:APT-108', doctorId: 'DOC-104', doctorName: 'Dr. Michael Taylor', serviceDepartment: 'Orthopedics', consultationType: 'In-person Consultation', patientId: 'P-10933', hospitalPatientId: 'ST-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933', medoraId: 'MED-PAT-008', billingType: 'OPD Consultation Fee & Radiology X-Ray', dateIssued: `${today} 08:45 AM`, invoiceDate: `${today} 08:45 AM`, date: `${today}`, paymentDate: 'Pending', paymentReference: 'Pending', receiptNumber: null, collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 430.00, paidAmount: 0.00, outstandingAmount: 430.00, status: 'Unpaid', paymentMethod: 'Pending Collection', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Unassigned', lineItems: [{ code: 'OPD-CON-02', category: 'OPD Consultation Fee', description: 'Specialist Doctor Consultation', qty: 1, unitPrice: 250.00, amount: 250.00 }, { code: 'OPD-RAD-01', category: 'Radiology', description: 'Radiology — Chest / Limb X-Ray', qty: 1, unitPrice: 180.00, amount: 180.00 }], paymentHistory: [] },
    { id: 'INV-104', facilityId: 'st-jude', billingCategory: 'Outpatient', appointmentId: 'APT-105', encounterId: 'ENC-2026-105', chargeKey: 'APT:APT-105', doctorId: 'DOC-102', doctorName: 'Dr. Robert Chen', serviceDepartment: 'Cardiology', consultationType: 'Teleconsultation', patientId: 'P-10711', hospitalPatientId: 'ST-10711', patientName: 'Olivia Wilson', mrn: 'MRN-10711', medoraId: 'MED-PAT-006', billingType: 'OPD Consultation Fee (Teleconsultation) & Lab Panel', dateIssued: `${today} 09:35 AM`, invoiceDate: `${today} 09:35 AM`, date: `${today}`, paymentDate: `${today} 09:38 AM`, paymentReference: 'PAY-2026-104', receiptNumber: 'REC-2026-104', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 205.00, paidAmount: 205.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Mobile Money', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', lineItems: [{ code: 'OPD-TEL-01', category: 'OPD Consultation Fee', description: 'Teleconsultation Session', qty: 1, unitPrice: 120.00, amount: 120.00 }, { code: 'OPD-LAB-01', category: 'Laboratory', description: 'Laboratory — Complete Blood Count (CBC)', qty: 1, unitPrice: 85.00, amount: 85.00 }], paymentHistory: [{ reference: 'PAY-2026-104', receiptNumber: 'REC-2026-104', date: `${today} 09:38 AM`, amount: 205.00, method: 'Mobile Money', status: 'Confirmed', serviceDepartment: 'Cardiology', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-105', facilityId: 'st-jude', billingCategory: 'Inpatient', admissionId: 'ADM-101', isDischargeBill: false, serviceDepartment: 'Cardiology', patientId: 'P-10602', hospitalPatientId: 'ST-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', medoraId: 'MED-PAT-005', billingType: 'Inpatient Billing Account (ADM-101 — Active)', dateIssued: `${yesterday} 08:00 AM`, invoiceDate: `${yesterday} 08:00 AM`, date: `${yesterday}`, paymentDate: `${yesterday} 08:15 AM`, paymentReference: 'PAY-2026-105', receiptNumber: 'REC-2026-105', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 960.00, paidAmount: 250.00, outstandingAmount: 710.00, status: 'Partially Paid', paymentMethod: 'Card Terminal', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', paymentHistory: [{ reference: 'PAY-2026-105', receiptNumber: 'REC-2026-105', date: `${yesterday} 08:15 AM`, amount: 250.00, method: 'Card Terminal', status: 'Confirmed', serviceDepartment: 'Cardiology', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-106', facilityId: 'st-jude', billingCategory: 'Inpatient', admissionId: 'ADM-102', isDischargeBill: false, serviceDepartment: 'General Medicine', patientId: 'P-10294', hospitalPatientId: 'ST-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', medoraId: 'MED-PAT-001', billingType: 'Inpatient Billing Account (ADM-102 — Ready for Final Bill)', dateIssued: `${today} 09:45 AM`, invoiceDate: `${today} 09:45 AM`, date: `${today}`, paymentDate: `${past3Days} 03:00 PM`, paymentReference: 'PAY-2026-106', receiptNumber: 'REC-2026-106', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 1960.00, paidAmount: 500.00, outstandingAmount: 1460.00, status: 'Partially Paid', paymentMethod: 'Bank Transfer', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', paymentHistory: [{ reference: 'PAY-2026-106', receiptNumber: 'REC-2026-106', date: `${past3Days} 03:00 PM`, amount: 500.00, method: 'Bank Transfer', status: 'Confirmed', serviceDepartment: 'General Medicine', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-107', facilityId: 'st-jude', billingCategory: 'Inpatient', admissionId: 'ADM-103', isDischargeBill: false, serviceDepartment: 'Orthopedics', patientId: 'P-10382', hospitalPatientId: 'ST-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', medoraId: 'MED-PAT-002', billingType: 'Inpatient Billing Account (ADM-103 — Active)', dateIssued: `${past2Days} 10:00 AM`, invoiceDate: `${past2Days} 10:00 AM`, date: `${past2Days}`, paymentDate: `${past2Days} 10:20 AM`, paymentReference: 'PAY-2026-107', receiptNumber: 'REC-2026-107', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 2020.00, paidAmount: 600.00, outstandingAmount: 1420.00, status: 'Partially Paid', paymentMethod: 'Card Terminal', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', paymentHistory: [{ reference: 'PAY-2026-107', receiptNumber: 'REC-2026-107', date: `${past2Days} 10:20 AM`, amount: 600.00, method: 'Card Terminal', status: 'Confirmed', serviceDepartment: 'Orthopedics', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-108', facilityId: 'st-jude', billingCategory: 'Inpatient', admissionId: 'ADM-104', isDischargeBill: true, serviceDepartment: 'General Medicine', patientId: 'P-10822', hospitalPatientId: 'ST-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', medoraId: 'MED-PAT-007', billingType: 'Consolidated Final Discharge Bill (ADM-104)', dateIssued: `${today} 09:20 AM`, invoiceDate: `${today} 09:20 AM`, date: `${today}`, paymentDate: `${yesterday} 09:15 AM`, paymentReference: 'PAY-2026-108', receiptNumber: 'REC-2026-108', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 740.00, paidAmount: 200.00, outstandingAmount: 540.00, status: 'Partially Paid', paymentMethod: 'Cash', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', paymentHistory: [{ reference: 'PAY-2026-108', receiptNumber: 'REC-2026-108', date: `${yesterday} 09:15 AM`, amount: 200.00, method: 'Cash', status: 'Confirmed', serviceDepartment: 'General Medicine', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },
    { id: 'INV-109', facilityId: 'st-jude', billingCategory: 'Inpatient', admissionId: 'ADM-100', isDischargeBill: true, serviceDepartment: 'Neurology', patientId: 'P-10711', hospitalPatientId: 'ST-10711', patientName: 'Olivia Wilson', mrn: 'MRN-10711', medoraId: 'MED-PAT-006', billingType: 'Consolidated Final Discharge Bill (ADM-100)', dateIssued: `${past3Days} 11:30 AM`, invoiceDate: `${past3Days} 11:30 AM`, date: `${past3Days}`, paymentDate: `${past3Days} 11:45 AM`, paymentReference: 'PAY-2026-109', receiptNumber: 'REC-2026-109', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', totalAmount: 760.00, paidAmount: 760.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Mobile Money', recordedBy: 'Sarah Boateng (CSH-2026-004)', cashier: 'Sarah Boateng (CSH-2026-004)', paymentHistory: [{ reference: 'PAY-2026-109', receiptNumber: 'REC-2026-109', date: `${past3Days} 11:45 AM`, amount: 760.00, method: 'Mobile Money', status: 'Confirmed', serviceDepartment: 'Neurology', collectingCounter: 'Reception Counter 1 (OPD Front Desk)', shiftId: 'SHF-2026-AM-01', recordedBy: 'Sarah Boateng (CSH-2026-004)' }] },

    // Metro General (5)
    { id: 'INV-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', billingType: 'Trauma Evaluation & Fracture Casting', dateIssued: `${today} 08:20 AM`, invoiceDate: `${today} 08:20 AM`, date: `${today}`, totalAmount: 340.00, paidAmount: 340.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Insurance Verified', cashier: 'Kofi Annan (REC-022)' },
    { id: 'INV-202', facilityId: 'metro-gen', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', billingType: 'Geriatric Comprehensive Assessment', dateIssued: `${today} 08:40 AM`, invoiceDate: `${today} 08:40 AM`, date: `${today}`, totalAmount: 210.00, paidAmount: 210.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Medicare Direct Copay', cashier: 'Kofi Annan (REC-022)' },
    { id: 'INV-203', facilityId: 'metro-gen', patientId: 'P-20104', patientName: 'Emma Williams', mrn: 'MRN-20104', billingType: 'Outpatient Dressing & Consultation', dateIssued: `${today} 09:00 AM`, invoiceDate: `${today} 09:00 AM`, date: `${today}`, totalAmount: 140.00, paidAmount: 0.00, outstandingAmount: 140.00, status: 'Pending', paymentMethod: 'Cashier Slip Issued', cashier: 'Unassigned' },
    { id: 'INV-204', facilityId: 'metro-gen', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', mrn: 'MRN-20105', billingType: 'Internal Medicine Consultation', dateIssued: `${today} 09:15 AM`, invoiceDate: `${today} 09:15 AM`, date: `${today}`, totalAmount: 190.00, paidAmount: 190.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Mobile Money', cashier: 'Kofi Annan (REC-022)' },
    { id: 'INV-205', facilityId: 'metro-gen', patientId: 'P-20103', patientName: 'James Anderson', mrn: 'MRN-20103', billingType: 'Inpatient Ward Admission Deposit', dateIssued: `${yesterday} 11:00 AM`, invoiceDate: `${yesterday} 11:00 AM`, date: `${yesterday}`, totalAmount: 650.00, paidAmount: 650.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Credit Card', cashier: 'Kofi Annan (REC-022)' },

    // Highland Clinic (5)
    { id: 'INV-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', billingType: 'Family Practice & Chronic Refill Copay', dateIssued: `${today} 08:40 AM`, invoiceDate: `${today} 08:40 AM`, date: `${today}`, totalAmount: 60.00, paidAmount: 60.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Insurance Copay', cashier: 'Adwoa Mensah (REC-031)' },
    { id: 'INV-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', billingType: 'Antenatal Consultation & Ultrasound Fee', dateIssued: `${today} 09:05 AM`, invoiceDate: `${today} 09:05 AM`, date: `${today}`, totalAmount: 220.00, paidAmount: 0.00, outstandingAmount: 220.00, status: 'Pending', paymentMethod: 'Awaiting Payment', cashier: 'Unassigned' },
    { id: 'INV-303', facilityId: 'highland', patientId: 'P-30103', patientName: 'Liam O\'Connor', mrn: 'MRN-30103', billingType: 'Ophthalmology Retinal Exam Fee', dateIssued: `${today} 09:20 AM`, invoiceDate: `${today} 09:20 AM`, date: `${today}`, totalAmount: 175.00, paidAmount: 175.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Debit Card', cashier: 'Adwoa Mensah (REC-031)' },
    { id: 'INV-304', facilityId: 'highland', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', billingType: 'General Ambulatory Consultation', dateIssued: `${today} 09:30 AM`, invoiceDate: `${today} 09:30 AM`, date: `${today}`, totalAmount: 130.00, paidAmount: 130.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Cash', cashier: 'Adwoa Mensah (REC-031)' },
    { id: 'INV-305', facilityId: 'highland', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', billingType: 'Physical Therapy Mobility Session', dateIssued: `${yesterday} 10:00 AM`, invoiceDate: `${yesterday} 10:00 AM`, date: `${yesterday}`, totalAmount: 110.00, paidAmount: 110.00, outstandingAmount: 0.00, status: 'Paid', paymentMethod: 'Credit Card', cashier: 'Adwoa Mensah (REC-031)' }
  ];

  // 19B. Care Program Billing (Chronic tracks and care plans)
  const careProgramBilling = [
    // St. Jude (3)
    { id: 'CPB-101', facilityId: 'st-jude', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', programName: 'Cardiovascular Care Track', cycle: 'Monthly Copay (Nov 2026)', amount: 75.00, paidAmount: 75.00, status: 'Active / Paid', nextBillingDate: `${next7Days}`, coordinator: 'Sister Clara Osei' },
    { id: 'CPB-102', facilityId: 'st-jude', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', programName: 'Hypertension Management', cycle: 'Quarterly Maintenance', amount: 150.00, paidAmount: 150.00, status: 'Active / Paid', nextBillingDate: '2027-01-10', coordinator: 'Sister Clara Osei' },
    { id: 'CPB-103', facilityId: 'st-jude', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', programName: 'Pediatric Asthma Care Plan', cycle: 'Bi-Monthly Review', amount: 90.00, paidAmount: 0.00, status: 'Pending Payment', nextBillingDate: `${next3Days}`, coordinator: 'Sister Janet Addo' },

    // Metro General (2)
    { id: 'CPB-201', facilityId: 'metro-gen', patientId: 'P-20104', patientName: 'Emma Williams', mrn: 'MRN-20104', programName: 'COPD Respiratory Wellness', cycle: 'Monthly Copay', amount: 85.00, paidAmount: 85.00, status: 'Active / Paid', nextBillingDate: `${next7Days}`, coordinator: 'Nurse Gary Miller' },
    { id: 'CPB-202', facilityId: 'metro-gen', patientId: 'P-20106', patientName: 'Rachel Green', mrn: 'MRN-20106', programName: 'Diabetic Foot & Wound Care', cycle: 'Weekly Dressing Plan', amount: 120.00, paidAmount: 0.00, status: 'Pending Payment', nextBillingDate: `${tomorrow}`, coordinator: 'Sister Monica Danquah' },

    // Highland Clinic (2)
    { id: 'CPB-301', facilityId: 'highland', patientId: 'P-30101', patientName: 'Isaac Quaye', mrn: 'MRN-30101', programName: 'Endocrine Glycemic Protocol', cycle: 'Quarterly Retainer', amount: 110.00, paidAmount: 110.00, status: 'Active / Paid', nextBillingDate: '2026-12-30', coordinator: 'Midwife Supervisor Grace Agyeman' },
    { id: 'CPB-302', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', programName: 'Antenatal High-Risk Monitoring', cycle: 'Trimester Retainer', amount: 200.00, paidAmount: 200.00, status: 'Active / Paid', nextBillingDate: '2027-01-15', coordinator: 'Midwife Supervisor Grace Agyeman' }
  ];

  // 19C. Package Billing (Maternity, Surgery, Rehab bundles)
  const packageBilling = [
    // St. Jude (3)
    { id: 'PKG-101', facilityId: 'st-jude', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382', packageName: 'Comprehensive Knee Joint Rehab Package', sessions: '10 Sessions Included', totalCost: 850.00, paidAmount: 850.00, status: 'Paid & Active', validity: '2027-02-14' },
    { id: 'PKG-102', facilityId: 'st-jude', patientId: 'P-10550', patientName: 'Amara Okafor', mrn: 'MRN-10550', packageName: 'Executive Wellness & Cardiovascular Screening', sessions: 'Single Comprehensive Screening', totalCost: 450.00, paidAmount: 450.00, status: 'Paid & Active', validity: '2026-12-31' },
    { id: 'PKG-103', facilityId: 'st-jude', patientId: 'P-10711', patientName: 'Olivia Wilson', mrn: 'MRN-10711', packageName: 'Annual Telehealth Family Bundle', sessions: '12 Virtual Consults', totalCost: 350.00, paidAmount: 0.00, status: 'Invoice Generated', validity: '2027-11-20' },

    // Metro General (2)
    { id: 'PKG-201', facilityId: 'metro-gen', patientId: 'P-20101', patientName: 'Daniel Thompson', mrn: 'MRN-20101', packageName: 'Post-Trauma Orthopedic Cast & Physio Bundle', sessions: '6 Clinical Reviews', totalCost: 600.00, paidAmount: 600.00, status: 'Paid & Active', validity: '2027-03-31' },
    { id: 'PKG-202', facilityId: 'metro-gen', patientId: 'P-20102', patientName: 'Sophia Mitchell', mrn: 'MRN-20102', packageName: 'Senior Geriatric Mobility & Hearing Bundle', sessions: '4 Inpatient Day Reviews', totalCost: 520.00, paidAmount: 520.00, status: 'Paid & Active', validity: '2027-01-31' },

    // Highland Clinic (2)
    { id: 'PKG-301', facilityId: 'highland', patientId: 'P-30102', patientName: 'Abena Appiah', mrn: 'MRN-30102', packageName: 'Complete Antenatal & Delivery Care Package', sessions: 'All Trimesters + Postnatal', totalCost: 1200.00, paidAmount: 1200.00, status: 'Paid & Active', validity: '2027-06-30' },
    { id: 'PKG-302', facilityId: 'highland', patientId: 'P-30107', patientName: 'Benjamin Hayes', mrn: 'MRN-30107', packageName: 'Spine & Lumbar Physical Therapy Block', sessions: '8 Physiotherapy Visits', totalCost: 480.00, paidAmount: 240.00, status: 'Deposit Paid (50%)', validity: '2027-02-28' }
  ];

  // 19D. Subscription Billing (Retainers, Family access plans)
  const subscriptionBilling = [
    // St. Jude (3)
    { id: 'SUB-101', facilityId: 'st-jude', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', planName: 'Medora Priority Primary Care Access', tier: 'Family Gold Tier', monthlyFee: 95.00, status: 'Auto-Renew Active', renewalDate: '2026-12-01', paymentMethod: 'Card on File' },
    { id: 'SUB-102', facilityId: 'st-jude', patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', planName: 'Chronic Care Continuity Plan', tier: 'Chronic Silver Tier', monthlyFee: 50.00, status: 'Auto-Renew Active', renewalDate: '2026-12-15', paymentMethod: 'Direct Debit' },
    { id: 'SUB-103', facilityId: 'st-jude', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822', planName: 'Emergency Triage & Ambulatory Fast-Track', tier: 'Individual Basic', monthlyFee: 35.00, status: 'Awaiting Renewal', renewalDate: '2026-11-30', paymentMethod: 'Mobile Money' },

    // Metro General (2)
    { id: 'SUB-201', facilityId: 'metro-gen', patientId: 'P-20105', patientName: 'Kofi Mensah-Bonsu', mrn: 'MRN-20105', planName: 'Executive Health Maintenance Retainer', tier: 'Corporate VIP', monthlyFee: 150.00, status: 'Auto-Renew Active', renewalDate: '2026-12-10', paymentMethod: 'Corporate Invoice' },
    { id: 'SUB-202', facilityId: 'metro-gen', patientId: 'P-20107', patientName: 'Tariq Al-Mansoor', mrn: 'MRN-20107', planName: 'Telemedicine Global Access Membership', tier: 'Digital Prime', monthlyFee: 65.00, status: 'Auto-Renew Active', renewalDate: '2026-12-05', paymentMethod: 'Credit Card' },

    // Highland Clinic (2)
    { id: 'SUB-301', facilityId: 'highland', patientId: 'P-30103', patientName: 'Liam O\'Connor', mrn: 'MRN-30103', planName: 'Ambulatory Wellness Retainer', tier: 'Senior Silver', monthlyFee: 55.00, status: 'Auto-Renew Active', renewalDate: '2026-12-20', paymentMethod: 'Direct Debit' },
    { id: 'SUB-302', facilityId: 'highland', patientId: 'P-30105', patientName: 'Joshua Davies', mrn: 'MRN-30105', planName: 'Student & Youth Health Club', tier: 'Community Access', monthlyFee: 25.00, status: 'Active Paid', renewalDate: '2027-01-05', paymentMethod: 'Mobile Money' }
  ];

  // 20. Messages / Conversations (>= 5 per facility, total >= 15)
  const conversations = [
    // St. Jude (7 contacts covering all staff categories)
    { id: 'MSG-101', facilityId: 'st-jude', contactName: 'Triage Nurse Station (Sister Clara)', department: 'General Medicine / Triage', role: 'Staff Coordination', category: 'Nursing', unread: 1, lastMessage: 'Samuel Mensah vitals stabilized; triage sheet updated.', time: '08:42 AM', messages: [{ sender: 'Triage Nurse Station', text: 'Samuel Mensah vitals stabilized; triage sheet updated.', time: '08:42 AM', fromMe: false }] },
    { id: 'MSG-102', facilityId: 'st-jude', contactName: 'Outpatient Pharmacy Desk', department: 'Pharmacy Dispatch', role: 'Staff Coordination', category: 'Pharmacy', unread: 0, lastMessage: 'RX-2026-3101 is ready for Samuel Mensah at Counter 3.', time: '08:38 AM', messages: [{ sender: 'Outpatient Pharmacy Desk', text: 'RX-2026-3101 is ready for Samuel Mensah at Counter 3.', time: '08:38 AM', fromMe: false }] },
    { id: 'MSG-103', facilityId: 'st-jude', contactName: 'Dr. Sarah Bennett', department: 'General Medicine', role: 'Doctor Direct', category: 'Doctors', unread: 0, lastMessage: 'Please slot Ethan Brooks in consultation room 102 next.', time: '08:30 AM', messages: [{ sender: 'Dr. Sarah Bennett', text: 'Please slot Ethan Brooks in consultation room 102 next.', time: '08:30 AM', fromMe: false }] },
    { id: 'MSG-104', facilityId: 'st-jude', contactName: 'Bed Management & Ward Control', department: 'Admissions Office', role: 'Staff Coordination', category: 'Admissions', unread: 0, lastMessage: 'Bed A-12 is being prepped for discharge turnover.', time: '08:15 AM', messages: [{ sender: 'Bed Management', text: 'Bed A-12 is being prepped for discharge turnover.', time: '08:15 AM', fromMe: false }] },
    { id: 'MSG-105', facilityId: 'st-jude', contactName: 'Central Cashier & Billing', department: 'Finance & Patient Accounts', role: 'Staff Coordination', category: 'Billing', unread: 0, lastMessage: 'Payment confirmed for Marcus Vance INV-102.', time: '08:05 AM', messages: [{ sender: 'Central Cashier', text: 'Payment confirmed for Marcus Vance INV-102.', time: '08:05 AM', fromMe: false }] },
    { id: 'MSG-106', facilityId: 'st-jude', contactName: 'Central Diagnostic Laboratory', department: 'Pathology & Diagnostics', role: 'Staff Coordination', category: 'Laboratory', unread: 0, lastMessage: 'STAT electrolyte panel completed for Samuel Mensah.', time: '08:00 AM', messages: [{ sender: 'Central Diagnostic Laboratory', text: 'STAT electrolyte panel completed for Samuel Mensah.', time: '08:00 AM', fromMe: false }] },
    { id: 'MSG-107', facilityId: 'st-jude', contactName: 'Front Desk Lead (Sister Beatrice)', department: 'Reception & Patient Services', role: 'Staff Coordination', category: 'Reception', unread: 0, lastMessage: 'Morning shift handover completed; all 4 intake desks operational.', time: '07:45 AM', messages: [{ sender: 'Sister Beatrice', text: 'Morning shift handover completed; all 4 intake desks operational.', time: '07:45 AM', fromMe: false }] },

    // Metro General (5)
    { id: 'MSG-201', facilityId: 'metro-gen', contactName: 'Trauma Bay Triage Lead', department: 'Emergency & Trauma', role: 'Staff Coordination', unread: 1, lastMessage: 'Kofi Mensah-Bonsu taken into trauma bay 1.', time: '08:30 AM', messages: [{ sender: 'Trauma Bay Triage', text: 'Kofi Mensah-Bonsu taken into trauma bay 1.', time: '08:30 AM', fromMe: false }] },
    { id: 'MSG-202', facilityId: 'metro-gen', contactName: 'Metro Inpatient Admissions', department: 'Bed Placement Desk', role: 'Staff Coordination', unread: 0, lastMessage: 'Bed M2-05 confirmed for Emma Williams.', time: '08:10 AM', messages: [{ sender: 'Inpatient Admissions', text: 'Bed M2-05 confirmed for Emma Williams.', time: '08:10 AM', fromMe: false }] },
    { id: 'MSG-203', facilityId: 'metro-gen', contactName: 'Dr. Julian Ramirez', department: 'Emergency Medicine', role: 'Doctor Direct', unread: 0, lastMessage: 'Send Daniel Thompson into Room 2 for fracture check.', time: '08:05 AM', messages: [{ sender: 'Dr. Julian Ramirez', text: 'Send Daniel Thompson into Room 2 for fracture check.', time: '08:05 AM', fromMe: false }] },
    { id: 'MSG-204', facilityId: 'metro-gen', contactName: 'Emergency Pharmacy Window', department: 'Pharmacy', role: 'Staff Coordination', unread: 0, lastMessage: 'Prescription for James Anderson packed and ready.', time: '07:55 AM', messages: [{ sender: 'Emergency Pharmacy', text: 'Prescription for James Anderson packed and ready.', time: '07:55 AM', fromMe: false }] },
    { id: 'MSG-205', facilityId: 'metro-gen', contactName: 'Cashier Desk A', department: 'Patient Billing', role: 'Staff Coordination', unread: 0, lastMessage: 'INV-201 cleared by Blue Cross portal.', time: '07:45 AM', messages: [{ sender: 'Cashier Desk A', text: 'INV-201 cleared by Blue Cross portal.', time: '07:45 AM', fromMe: false }] },

    // Highland Clinic (5)
    { id: 'MSG-301', facilityId: 'highland', contactName: 'Maternity Front Desk', department: 'Obstetrics & Gynecology', role: 'Staff Coordination', unread: 1, lastMessage: 'Abena Appiah ultrasound appointment scheduled for 10:30.', time: '08:35 AM', messages: [{ sender: 'Maternity Front Desk', text: 'Abena Appiah ultrasound appointment scheduled for 10:30.', time: '08:35 AM', fromMe: false }] },
    { id: 'MSG-302', facilityId: 'highland', contactName: 'Dr. Hannah Lindqvist', department: 'Family Practice', role: 'Doctor Direct', unread: 0, lastMessage: 'Running on schedule for morning clinic.', time: '08:20 AM', messages: [{ sender: 'Dr. Hannah Lindqvist', text: 'Running on schedule for morning clinic.', time: '08:20 AM', fromMe: false }] },
    { id: 'MSG-303', facilityId: 'highland', contactName: 'Highland Specialty Dispensary', department: 'Outpatient Pharmacy', role: 'Staff Coordination', unread: 0, lastMessage: 'Refill ready for Isaac Quaye Counter 1.', time: '08:15 AM', messages: [{ sender: 'Specialty Dispensary', text: 'Refill ready for Isaac Quaye Counter 1.', time: '08:15 AM', fromMe: false }] },
    { id: 'MSG-304', facilityId: 'highland', contactName: 'Rehab Studio Coordinator', department: 'Physical Therapy', role: 'Staff Coordination', unread: 0, lastMessage: 'Benjamin Hayes completed morning walking circuit.', time: '08:00 AM', messages: [{ sender: 'Rehab Studio', text: 'Benjamin Hayes completed morning walking circuit.', time: '08:00 AM', fromMe: false }] },
    { id: 'MSG-305', facilityId: 'highland', contactName: 'Highland Front Cashier', department: 'Patient Accounts', role: 'Staff Coordination', unread: 0, lastMessage: 'Cashier drawer balanced for morning shift.', time: '07:30 AM', messages: [{ sender: 'Highland Front Cashier', text: 'Cashier drawer balanced for morning shift.', time: '07:30 AM', fromMe: false }] }
  ];

  // 21. Notifications (REC-P1-019 Central feed of time-relevant alerts routed by priority/urgency)
  // Categories: New Appointment, Appointment Cancellation, Walk-in Registration, Admission Request, Payment Pending,
  // Doctor Schedule Changes, Duplicate Patient Alert, Identity Verification Alert, Consent Pending Alert, Referral Alert.
  const notifications = [
    // St. Jude Medical Center (12 alerts covering all 10 categories + consent restriction test)
    { id: 'NOTIF-101', facilityId: 'st-jude', category: 'Walk-in Registration', priority: 'Critical', type: 'Priority Alert', title: 'Walk-in Registration: Emergency Intake Q-101', desc: 'Samuel Mensah registered as emergency walk-in. Front-desk priority triage placement required.', time: '8 mins ago', read: false, acknowledged: false, relatedRoute: 'queue', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822' },
    { id: 'NOTIF-102', facilityId: 'st-jude', category: 'Admission Request', priority: 'Critical', type: 'Priority Alert', title: 'Admission Request: Urgent Bed Assignment (Ethan Brooks)', desc: 'Formal inpatient admission request created. Assign Ward, Room, and Bed in Ward C.', time: '15 mins ago', read: false, acknowledged: false, relatedRoute: 'admissions', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602' },
    { id: 'NOTIF-103', facilityId: 'st-jude', category: 'New Appointment', priority: 'Routine', type: 'Operational Alert', title: 'New Appointment: Marcus Vance (Cardiology Consultation)', desc: 'Marcus Vance confirmed for Cardiology Consultation with Dr. Robert Chen at 10:30 AM.', time: '22 mins ago', read: false, acknowledged: true, relatedRoute: 'appointments', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294' },
    { id: 'NOTIF-104', facilityId: 'st-jude', category: 'Appointment Cancellation', priority: 'High', type: 'Urgent Alert', title: 'Appointment Cancellation: APT-109 (Teleconsultation Slot Released)', desc: 'Olivia Wilson cancelled afternoon virtual general consult. Time slot released back to booking pool.', time: '30 mins ago', read: true, acknowledged: true, relatedRoute: 'appointments', patientId: 'P-10711', patientName: 'Olivia Wilson', mrn: 'MRN-10711' },
    { id: 'NOTIF-105', facilityId: 'st-jude', category: 'Payment Pending', priority: 'High', type: 'Urgent Alert', title: 'Payment Pending: Cashier Settlement Required (Grace Owusu)', desc: 'Prescription co-pay of GHS 45.00 pending settlement at Cashier Desk before medication release.', time: '38 mins ago', read: false, acknowledged: false, relatedRoute: 'billing', patientId: 'P-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933' },
    { id: 'NOTIF-106', facilityId: 'st-jude', category: 'Doctor Schedule Changes', priority: 'High', type: 'Urgent Alert', title: 'Doctor Schedule Delay: Dr. Michael Taylor (Orthopedics)', desc: 'Dr. Taylor delayed in surgical theater by approx 20 mins. Re-triage queue wait times accordingly.', time: '45 mins ago', read: true, acknowledged: true, relatedRoute: 'schedules', doctorId: 'DOC-102', doctorName: 'Dr. Michael Taylor' },
    { id: 'NOTIF-107', facilityId: 'st-jude', category: 'Duplicate Patient Alert', priority: 'High', type: 'Urgent Alert', title: 'Duplicate Patient Alert: Potential Record Collision (Mensah, S.)', desc: 'Identical telephone (+233 24 555 1082) & DOB detected across records P-10822 and P-10999. Merge review recommended.', time: '55 mins ago', read: false, acknowledged: false, relatedRoute: 'search', patientId: 'P-10822', patientName: 'Samuel Mensah', mrn: 'MRN-10822' },
    { id: 'NOTIF-108', facilityId: 'st-jude', category: 'Identity Verification Alert', priority: 'Routine', type: 'Operational Alert', title: 'Identity Verification Alert: Ghana Card Verification Required', desc: 'Grace Owusu presented Ghana Card GHA-728190284-9. Physical ID verification check pending front-desk review.', time: '1 hr ago', read: true, acknowledged: true, relatedRoute: 'identity', patientId: 'P-10933', patientName: 'Grace Owusu', mrn: 'MRN-10933' },
    { id: 'NOTIF-109', facilityId: 'st-jude', category: 'Consent Pending Alert', priority: 'Critical', type: 'Priority Alert', title: 'Consent Pending Alert: Emergency Authorization Renewal (Ethan Brooks)', desc: 'Ethan Brooks requires updated emergency authorization signature prior to cardiac ward admission.', time: '1.2 hrs ago', read: false, acknowledged: false, relatedRoute: 'consent', patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602' },
    { id: 'NOTIF-110', facilityId: 'st-jude', category: 'Referral Alert', priority: 'Routine', type: 'Operational Alert', title: 'Incoming Referral: St. Jude Family Clinic (Ref: REF-101)', desc: 'Inbound referral received from Dr. Frank Bioh for Marcus Vance. Schedule referred cardiology slot.', time: '1.5 hrs ago', read: true, acknowledged: true, relatedRoute: 'referrals', patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294' },
    { id: 'NOTIF-111', facilityId: 'st-jude', category: 'Consent Pending Alert', priority: 'Critical', type: 'Priority Alert', title: 'Consent Restriction Notice: Sensitive Specialty Review (Kwame Asante)', desc: 'Active patient consent restriction: Sensitive specialty intake masked under healthcare privacy directives.', time: '2 hrs ago', read: false, acknowledged: false, relatedRoute: 'consent', patientId: 'P-10449', patientName: 'Kwame Asante', mrn: 'MRN-10449', privacyRestricted: true },
    { id: 'NOTIF-112', facilityId: 'st-jude', category: 'New Appointment', priority: 'Routine', type: 'Operational Alert', title: 'New Appointment: Elena Rostova (Orthopedic Review)', desc: 'Routine follow-up consultation booked with Dr. Michael Taylor for tomorrow at 09:15 AM.', time: '2.5 hrs ago', read: true, acknowledged: true, relatedRoute: 'appointments', patientId: 'P-10382', patientName: 'Elena Rostova', mrn: 'MRN-10382' },

    // Metro General (5)
    { id: 'NOTIF-201', facilityId: 'metro-gen', title: 'Priority Alert: Emergency Trauma Arrival Q-201', desc: 'Kofi Mensah-Bonsu checked into emergency reception bay 1.', type: 'Priority Alert', time: '15 mins ago', read: false, acknowledged: false, relatedRoute: 'queue' },
    { id: 'NOTIF-202', facilityId: 'metro-gen', title: 'STAT Lab Results Available', desc: 'STAT troponin & blood gas completed for James Anderson.', type: 'Priority Alert', time: '25 mins ago', read: false, acknowledged: true, relatedRoute: 'laboratory' },
    { id: 'NOTIF-203', facilityId: 'metro-gen', title: 'Bed Assignment: Emma Williams', desc: 'Ward M2 Room 112 Bed M2-05 allocated.', type: 'Appointment Update', time: '40 mins ago', read: true, acknowledged: true, relatedRoute: 'admissions' },
    { id: 'NOTIF-204', facilityId: 'metro-gen', title: 'Prescription Ready: James Anderson', desc: 'Prescription RX-2026-4201 ready at Inpatient Dispensary.', type: 'Pharmacy Ready', time: '1 hr ago', read: true, acknowledged: true, relatedRoute: 'pharmacy' },
    { id: 'NOTIF-205', facilityId: 'metro-gen', title: 'Trauma Theater In Use', desc: 'Dr. Carlos Santana scrubbing for urgent fracture reduction.', type: 'Doctor Delay', time: '1.5 hrs ago', read: true, acknowledged: true, relatedRoute: 'schedules' },

    // Highland Clinic (5)
    { id: 'NOTIF-301', facilityId: 'highland', title: 'Antenatal Appointment Checked In', desc: 'Abena Appiah checked in for 09:00 AM consult with Dr. Kwame Boateng.', type: 'Appointment Update', time: '12 mins ago', read: false, acknowledged: true, relatedRoute: 'appointments' },
    { id: 'NOTIF-302', facilityId: 'highland', title: 'Point-of-Care Lab Complete: Isaac Quaye', desc: 'Rapid HbA1c test completed at diagnostic suite.', type: 'Priority Alert', time: '20 mins ago', read: false, acknowledged: true, relatedRoute: 'laboratory' },
    { id: 'NOTIF-303', facilityId: 'highland', title: 'Prescription Ready: Isaac Quaye', desc: 'Refill package RX-2026-5301 ready at Counter 1.', type: 'Pharmacy Ready', time: '30 mins ago', read: true, acknowledged: true, relatedRoute: 'pharmacy' },
    { id: 'NOTIF-304', facilityId: 'highland', title: 'Day Recovery Bed Allocated', desc: 'Suite H1 Bed H1-01 assigned to Abena Appiah for maternity observation.', type: 'Appointment Update', time: '45 mins ago', read: true, acknowledged: true, relatedRoute: 'admissions' },
    { id: 'NOTIF-305', facilityId: 'highland', title: 'Schedule Update: Dr. Nathan Ross', desc: 'Dr. Nathan Ross has opened 2 additional afternoon consult slots.', type: 'Appointment Update', time: '1 hr ago', read: true, acknowledged: true, relatedRoute: 'schedules' }
  ];

  // 22. Audit & Activity Logs (>= 8 per facility, total >= 24)
  const auditLogs = [
    // St. Jude (14 comprehensive records covering Login, Registration, Appointments, Payments, User Activity)
    { id: 'AUD-101', facilityId: 'st-jude', timestamp: `${today} 09:18 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Patient Registration', action: 'Register Patient', recordRef: 'P-10933 (Grace Owusu)', outcome: 'Success' },
    { id: 'AUD-102', facilityId: 'st-jude', timestamp: `${today} 09:05 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Appointment Management', action: 'Check-in Patient', recordRef: 'APT-101 (Marcus Vance)', outcome: 'Checked In' },
    { id: 'AUD-103', facilityId: 'st-jude', timestamp: `${today} 08:45 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Billing & Cashier', action: 'Process Payment', recordRef: 'INV-101 (Samuel Mensah)', outcome: 'Payment Received (GHS 180.00)' },
    { id: 'AUD-104', facilityId: 'st-jude', timestamp: `${today} 08:35 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Walk-in Management', action: 'Register Emergency Walk-in', recordRef: 'Token Q-101 (Samuel Mensah)', outcome: 'Priority Alert Dispatched' },
    { id: 'AUD-105', facilityId: 'st-jude', timestamp: `${today} 08:20 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Queue Dispatch', action: 'Call Next Queue Token', recordRef: 'Token Q-101 (Samuel Mensah)', outcome: 'Routed to Room 102' },
    { id: 'AUD-106', facilityId: 'st-jude', timestamp: `${today} 07:55 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Admission Intake', action: 'Emergency Admission Request', recordRef: 'ADM-101 (Ethan Brooks)', outcome: 'Ward C Bed Allocated' },
    { id: 'AUD-107', facilityId: 'st-jude', timestamp: `${today} 07:40 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Consent Verification', action: 'Validate General Consent', recordRef: 'CNS-101 (Marcus Vance)', outcome: 'Verified Valid' },
    { id: 'AUD-108', facilityId: 'st-jude', timestamp: `${today} 07:30 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Authentication', action: 'Shift Sign-in', recordRef: 'Morning Front Desk Shift (Station 1)', outcome: 'Authenticated' },
    { id: 'AUD-109', facilityId: 'st-jude', timestamp: `${today} 07:29 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Authentication', action: 'MFA OTP Verification', recordRef: 'Security Challenge SMS (+1 312 555-0142)', outcome: 'Verified Valid' },
    { id: 'AUD-110', facilityId: 'st-jude', timestamp: `${today} 07:28 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Authentication', action: 'Workstation Credential Login', recordRef: 'Terminal IP 192.168.1.14', outcome: 'Password Accepted' },
    { id: 'AUD-111', facilityId: 'st-jude', timestamp: `${today} 09:22 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Identity Verification', action: 'Ghana Card Biometric Verification', recordRef: 'GHA-728190284-9 (Grace Owusu)', outcome: 'ID Verified' },
    { id: 'AUD-112', facilityId: 'st-jude', timestamp: `${today} 09:30 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Appointment Management', action: 'Reschedule Appointment Slot', recordRef: 'APT-112 (Elena Rostova)', outcome: 'Slot Updated to 10:00 AM' },
    { id: 'AUD-113', facilityId: 'st-jude', timestamp: `${today} 09:35 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Billing & Cashier', action: 'Generate Consultation Invoice', recordRef: 'INV-102 (Marcus Vance)', outcome: 'Invoice Issued (GHS 250.00)' },
    { id: 'AUD-114', facilityId: 'st-jude', timestamp: `${today} 09:40 AM`, staffName: 'Olivia Carter (REC-014)', module: 'Billing & Cashier', action: 'Apply Authorized Discount', recordRef: 'Senior Citizen Discount 10% (INV-104)', outcome: 'Approval Logged' },

    // Metro General (8)
    { id: 'AUD-201', facilityId: 'metro-gen', timestamp: `${today} 09:20 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Patient Registration', action: 'Register Patient', recordRef: 'P-20108 (Chloe Bennett)', outcome: 'Success' },
    { id: 'AUD-202', facilityId: 'metro-gen', timestamp: `${today} 09:05 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Appointment Management', action: 'Check-in Patient', recordRef: 'APT-201 (Daniel Thompson)', outcome: 'Checked In' },
    { id: 'AUD-203', facilityId: 'metro-gen', timestamp: `${today} 08:50 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Billing & Cashier', action: 'Process Payment', recordRef: 'INV-201 (Daniel Thompson)', outcome: 'Payment Received (GHS 340.00)' },
    { id: 'AUD-204', facilityId: 'metro-gen', timestamp: `${today} 08:35 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Walk-in Management', action: 'Register Emergency Walk-in', recordRef: 'Token Q-201 (Kofi Mensah-Bonsu)', outcome: 'Trauma Bay Alert Sent' },
    { id: 'AUD-205', facilityId: 'metro-gen', timestamp: `${today} 08:20 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Queue Dispatch', action: 'Call Next Queue Token', recordRef: 'Token Q-201 (Kofi Mensah-Bonsu)', outcome: 'Routed to Trauma Bay 1' },
    { id: 'AUD-206', facilityId: 'metro-gen', timestamp: `${today} 08:00 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Admission Intake', action: 'Direct Emergency Admission', recordRef: 'ADM-201 (James Anderson)', outcome: 'Ward M1 Bed Allocated' },
    { id: 'AUD-207', facilityId: 'metro-gen', timestamp: `${today} 07:45 AM`, staffName: 'Kofi Annan (REC-022)', module: 'Document Management', action: 'Upload Admission Order', recordRef: 'DOC-201 (James Anderson)', outcome: 'Archived' },
    { id: 'AUD-208', facilityId: 'metro-gen', timestamp: `${today} 07:30 AM`, staffName: 'Kofi Annan (REC-022)', module: 'System Access', action: 'Shift Sign-in', recordRef: 'Metro Acute Front Desk Shift', outcome: 'Authenticated' },

    // Highland Clinic (8)
    { id: 'AUD-301', facilityId: 'highland', timestamp: `${today} 09:30 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Patient Registration', action: 'Register Patient', recordRef: 'P-30108 (Selina Arthur)', outcome: 'Success' },
    { id: 'AUD-302', facilityId: 'highland', timestamp: `${today} 09:10 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Appointment Management', action: 'Check-in Patient', recordRef: 'APT-301 (Isaac Quaye)', outcome: 'Checked In' },
    { id: 'AUD-303', facilityId: 'highland', timestamp: `${today} 08:50 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Billing & Cashier', action: 'Process Payment', recordRef: 'INV-301 (Isaac Quaye)', outcome: 'Payment Received (GHS 60.00)' },
    { id: 'AUD-304', facilityId: 'highland', timestamp: `${today} 08:35 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Walk-in Management', action: 'Register Walk-in', recordRef: 'Token Q-301 (Joshua Davies)', outcome: 'Assigned to Suite 3' },
    { id: 'AUD-305', facilityId: 'highland', timestamp: `${today} 08:20 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Queue Dispatch', action: 'Call Next Queue Token', recordRef: 'Token Q-301 (Joshua Davies)', outcome: 'Routed to Consulting Room 3' },
    { id: 'AUD-306', facilityId: 'highland', timestamp: `${today} 08:05 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Admission Intake', action: 'Day Recovery Admission', recordRef: 'ADM-301 (Abena Appiah)', outcome: 'Suite H1 Bed Assigned' },
    { id: 'AUD-307', facilityId: 'highland', timestamp: `${today} 07:50 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'Care Program Coordination', action: 'Enroll in Maternal Wellness', recordRef: 'CP-302 (Abena Appiah)', outcome: 'Enrolled' },
    { id: 'AUD-308', facilityId: 'highland', timestamp: `${today} 07:30 AM`, staffName: 'Adwoa Mensah (REC-031)', module: 'System Access', action: 'Shift Sign-in', recordRef: 'Highland Specialty Front Desk', outcome: 'Authenticated' }
  ];

  // 23. Clinical Alerts & Reception Safety (>= 6 realistic reception-related alerts)
  const clinicalAlerts = [
    {
      id: 'ALT-101',
      facilityId: 'st-jude',
      patientId: 'P-10822',
      patientName: 'Samuel Mensah',
      mrn: 'MRN-10822',
      title: 'Emergency Intake Request',
      type: 'Emergency Intake Request',
      description: 'Emergency patient awaiting priority registration — Token Q-101 flagged for rapid reception intake and priority triage.',
      severity: 'Critical',
      time: `${today} 08:35 AM`,
      department: 'Emergency Department',
      status: 'Pending Acknowledgement',
      acknowledged: false,
      acknowledgedBy: null,
      acknowledgedAt: null,
      acknowledgementNote: '',
      staffNotified: false,
      staffNotifications: [],
      resolved: false,
      resolvedBy: null,
      resolvedAt: null,
      resolutionNotes: '',
      linkedNotificationId: 'NOTIF-101'
    },
    {
      id: 'ALT-102',
      facilityId: 'st-jude',
      patientId: 'P-10602',
      patientName: 'Ethan Brooks',
      mrn: 'MRN-10602',
      title: 'Emergency Admission Request',
      type: 'Emergency Admission Request',
      description: 'STAT inpatient admission request from Dr. Bennett — Bed C-04 allocation required immediately for cardiac observation.',
      severity: 'Critical',
      time: `${today} 08:15 AM`,
      department: 'Admissions',
      status: 'Acknowledged',
      acknowledged: true,
      acknowledgedBy: 'Olivia Carter (REC-2026-014)',
      acknowledgedAt: `${today} 08:18 AM`,
      acknowledgementNote: 'Admission request reviewed at front desk; preparing bed coordination notice.',
      staffNotified: false,
      staffNotifications: [],
      resolved: false,
      resolvedBy: null,
      resolvedAt: null,
      resolutionNotes: '',
      linkedNotificationId: 'NOTIF-102'
    },
    {
      id: 'ALT-103',
      facilityId: 'st-jude',
      patientId: 'P-10933',
      patientName: 'Grace Owusu',
      mrn: 'MRN-10933',
      title: 'Critical Identity Mismatch',
      type: 'Critical Identity Mismatch',
      description: 'Ghana Card biometric validation flag — NIR photo mismatch detected against physical patient at Counter 2.',
      severity: 'Critical',
      time: `${today} 08:05 AM`,
      department: 'Patient Administration',
      status: 'Pending Acknowledgement',
      acknowledged: false,
      acknowledgedBy: null,
      acknowledgedAt: null,
      acknowledgementNote: '',
      staffNotified: false,
      staffNotifications: [],
      resolved: false,
      resolvedBy: null,
      resolvedAt: null,
      resolutionNotes: '',
      linkedNotificationId: 'NOTIF-108'
    },
    {
      id: 'ALT-104',
      facilityId: 'st-jude',
      patientId: 'P-10382',
      patientName: 'Elena Rostova',
      mrn: 'MRN-10382',
      title: 'Missing Mandatory Consent',
      type: 'Missing Mandatory Consent',
      description: 'Orthopedic procedure scheduled for 10:30 AM lacks signed procedural authorization document in chart.',
      severity: 'Warning',
      time: `${today} 07:55 AM`,
      department: 'Doctors',
      status: 'Pending Acknowledgement',
      acknowledged: false,
      acknowledgedBy: null,
      acknowledgedAt: null,
      acknowledgementNote: '',
      staffNotified: false,
      staffNotifications: [],
      resolved: false,
      resolvedBy: null,
      resolvedAt: null,
      resolutionNotes: '',
      linkedNotificationId: null
    },
    {
      id: 'ALT-105',
      facilityId: 'st-jude',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      mrn: 'MRN-10294',
      title: 'Urgent Triage Coordination',
      type: 'Urgent Triage Coordination',
      description: 'Priority triage review requested during front-desk intake; coordinate fast-track escort to Consulting Room 102.',
      severity: 'Warning',
      time: `${today} 07:40 AM`,
      department: 'Nursing / Triage',
      status: 'Staff Notified',
      acknowledged: true,
      acknowledgedBy: 'Olivia Carter (REC-2026-014)',
      acknowledgedAt: `${today} 07:43 AM`,
      acknowledgementNote: 'Patient seated in priority waiting area near Triage Station.',
      staffNotified: true,
      staffNotifications: [
        {
          id: 'STN-101',
          alertId: 'ALT-105',
          alertTitle: 'Urgent Triage Coordination',
          alertSeverity: 'Warning',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          department: 'Nursing / Triage',
          staffMember: 'Sister Clara (Triage Nurse Lead)',
          notes: 'Patient arrived at Main Reception Desk 1 and requires prompt nursing triage escort to Room 102.',
          sentBy: 'Olivia Carter (REC-2026-014)',
          timestamp: `${today} 07:45 AM`,
          simulated: true,
          status: 'Staff Notified'
        }
      ],
      resolved: false,
      resolvedBy: null,
      resolvedAt: null,
      resolutionNotes: '',
      linkedNotificationId: null
    },
    {
      id: 'ALT-106',
      facilityId: 'st-jude',
      patientId: 'P-10550',
      patientName: 'Charlotte Reed',
      mrn: 'MRN-10550',
      title: 'Urgent Patient Transfer Coordination',
      type: 'Urgent Patient Transfer Coordination',
      description: 'Inter-facility transfer dispatch coordination needed with Metro Trauma Center for specialized imaging review.',
      severity: 'Warning',
      time: `${yesterday} 04:30 PM`,
      department: 'Specialist Referrals',
      status: 'Resolved',
      acknowledged: true,
      acknowledgedBy: 'Olivia Carter (REC-2026-014)',
      acknowledgedAt: `${yesterday} 04:34 PM`,
      acknowledgementNote: 'Transfer administrative manifest prepared and confirmed at front desk.',
      staffNotified: true,
      staffNotifications: [
        {
          id: 'STN-102',
          alertId: 'ALT-106',
          alertTitle: 'Urgent Patient Transfer Coordination',
          alertSeverity: 'Warning',
          patientId: 'P-10550',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10550',
          department: 'Specialist Referrals',
          staffMember: 'Inter-Facility Transfer & Referral Desk',
          notes: 'Transport paperwork ready for attending physician clinical sign-off prior to ambulance dispatch.',
          sentBy: 'Olivia Carter (REC-2026-014)',
          timestamp: `${yesterday} 04:38 PM`,
          simulated: true,
          status: 'Staff Notified'
        }
      ],
      resolved: true,
      resolvedBy: 'Dr. Emily Stone (Neurology)',
      resolvedAt: `${yesterday} 05:15 PM`,
      resolutionNotes: 'Clinical transfer sign-off completed by attending physician and ambulance transport dispatched.',
      linkedNotificationId: null
    }
  ];

  // 24. Staff Coordination Notifications Dataset (Replaces Clinical Escalations in Reception Portal)
  const staffNotifications = [
    {
      id: 'STN-101',
      facilityId: 'st-jude',
      alertId: 'ALT-105',
      alertTitle: 'Urgent Triage Coordination',
      alertSeverity: 'Warning',
      patientId: 'P-10294',
      patientName: 'Marcus Vance',
      mrn: 'MRN-10294',
      department: 'Nursing / Triage',
      staffMember: 'Sister Clara (Triage Nurse Lead)',
      notes: 'Patient arrived at Main Reception Desk 1 and requires prompt nursing triage escort to Room 102.',
      sentBy: 'Olivia Carter (REC-2026-014)',
      timestamp: `${today} 07:45 AM`,
      simulated: true,
      status: 'Staff Notified'
    },
    {
      id: 'STN-102',
      facilityId: 'st-jude',
      alertId: 'ALT-106',
      alertTitle: 'Urgent Patient Transfer Coordination',
      alertSeverity: 'Warning',
      patientId: 'P-10550',
      patientName: 'Charlotte Reed',
      mrn: 'MRN-10550',
      department: 'Specialist Referrals',
      staffMember: 'Inter-Facility Transfer & Referral Desk',
      notes: 'Transport paperwork ready for attending physician clinical sign-off prior to ambulance dispatch.',
      sentBy: 'Olivia Carter (REC-2026-014)',
      timestamp: `${yesterday} 04:38 PM`,
      simulated: true,
      status: 'Resolved'
    }
  ];

  const escalations = [];

  // 25. Support Data (Categories, FAQs & Technical Tickets)
  const supportData = {
    categories: [
      { name: 'Patient Registration & Identity', icon: 'registration', count: '8 Guides' },
      { name: 'Appointment Management', icon: 'appointments', count: '10 Guides' },
      { name: 'Queue & Check-in', icon: 'queue', count: '6 Guides' },
      { name: 'Admissions & Emergency Intake', icon: 'admissions', count: '7 Guides' },
      { name: 'Billing & Payments', icon: 'billing', count: '9 Guides' },
      { name: 'Department Coordination', icon: 'departments', count: '6 Guides' },
      { name: 'Consent Management', icon: 'consent', count: '5 Guides' },
      { name: 'Messages & Clinical Alerts', icon: 'clinical-alerts', count: '7 Guides' },
      { name: 'Account, Security & Governance', icon: 'settings', count: '4 Guides' }
    ],
    faqs: [
      {
        q: 'How do I register a new patient?',
        a: 'Navigate to Patients & Registration (#patients) and click "Register Patient". Complete the required demographic fields, Ghana Card national identity verification, and contact info. The system automatically provisions a unique MRN and MEDORA Health ID.'
      },
      {
        q: "How do I verify a patient's identity?",
        a: 'Enter the patient\'s Ghana National ID into the registration or search form and click "Verify Identity". The portal simulates real-time query against the National Identity Register (NIR) and returns biometric verification status.'
      },
      {
        q: 'How do I handle duplicate patient records?',
        a: 'When an alert or warning banner flags a duplicate patient record, navigate to the Duplicate Records tab under Patients & Registration. You can view the side-by-side comparison, link identical charts, or dispatch an administrative merge request.'
      },
      {
        q: 'How do I prioritize an emergency walk-in patient?',
        a: 'Open Queue & Check-in (#queue) and click "Register Walk-in". Mark the triage priority as "Emergency / STAT". The token (e.g. Q-101) is fast-tracked to the top of the waiting lounge queue and alerts attending clinical teams.'
      },
      {
        q: 'How do I reschedule an appointment?',
        a: 'From Appointments (#appointments), locate the patient in Today\'s or Upcoming Appointments, click "Reschedule", select the new date and time slot from available doctor consultation hours, and confirm the change.'
      },
      {
        q: 'How do I request missing patient consent?',
        a: 'Navigate to Consent Management (#consent-management), locate the patient flagged with Missing or Pending Consent, click "Request Consent", select communication channel (SMS / Email / WhatsApp / Patient Portal), and click Send Request.'
      },
      {
        q: 'How do I escalate an urgent alert?',
        a: 'From the Clinical Alerts page (#clinical-alerts), click the "Escalate" action on the relevant alert row. Select the clinical or administrative recipient (Assigned Doctor, Triage Nurse, Emergency Department, etc.), provide reason and priority, and confirm escalation.'
      },
      {
        q: 'How do I process patient check-out?',
        a: 'In Queue & Check-in (#queue), go to the "Check-out" tab. Verify that all consultation encounters, pharmacy dispensations, or cashier invoices are marked cleared, and click "Check-out" to archive the patient visit.'
      }
    ],
    tickets: [
      {
        id: 'TKT-2026-101',
        subject: 'Scanner Driver Disconnect on Station 2',
        category: 'Hardware & Peripherals',
        priority: 'Medium',
        date: '2026-11-28',
        status: 'In Progress',
        description: 'Flatbed Fujitsu document scanner intermittently loses USB connection during batch intake.'
      },
      {
        id: 'TKT-2026-102',
        subject: 'Biometric NIR Fingerprint Scanner Timeout',
        category: 'Identity / NIR API',
        priority: 'High',
        date: '2026-11-29',
        status: 'Open',
        description: 'Ghana Card biometric handshake reports gateway timeout on intake counter 3.'
      },
      {
        id: 'TKT-2026-103',
        subject: 'Queue Display Monitor HDMI Signal Drop',
        category: 'AV & Lounge Display',
        priority: 'Low',
        date: '2026-11-26',
        status: 'Resolved',
        description: 'Lounge waiting TV 1 showed black screen for 10 minutes; HDMI cable reseated and verified.'
      }
    ]
  };

  // 25. Universal Medora Master Registry (Demo Cross-Facility Lookup — Authorized Demographics Only, NO External Clinical Records)
  const universalMedoraRegistry = [
    {
      medoraId: 'MED-PAT-001',
      healthId: 'MID-GH-829410',
      name: 'Marcus Vance',
      dob: '1968-04-12',
      dobVerified: true,
      age: 58,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '+1 (312) 555-2194',
      email: 'marcus.vance@example.com',
      address: '428 Elmwood Ave, Chicago, IL 60611',
      ghanaCardId: 'GHA-718294012-3',
      identityStatus: 'Verified',
      facilityAssociations: [
        { facilityId: 'st-jude', facilityName: 'St. Jude Medical Center', facilityPatientId: 'ST-10294' },
        { facilityId: 'mercy-general', facilityName: 'Mercy General Hospital', facilityPatientId: 'MG-20451' }
      ]
    },
    {
      medoraId: 'MED-PAT-002',
      healthId: 'MID-GH-492819',
      name: 'Elena Rostova',
      dob: '1992-09-23',
      dobVerified: true,
      age: 34,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+1 (312) 555-4819',
      email: 'elena.rostova@example.com',
      address: '915 N Michigan Ave, Apt 14B, Chicago, IL 60611',
      ghanaCardId: 'GHA-920184719-1',
      identityStatus: 'Verified',
      facilityAssociations: [
        { facilityId: 'st-jude', facilityName: 'St. Jude Medical Center', facilityPatientId: 'ST-10382' }
      ]
    },
    {
      medoraId: 'MED-PAT-009',
      healthId: 'MID-GH-551902',
      name: 'Nana Kwame Mensah',
      dob: '1980-08-19',
      dobVerified: true,
      age: 46,
      ageUnit: 'Years',
      gender: 'Male',
      phone: '+233 24 555 8910',
      email: 'nana.mensah@example.com',
      address: '19 Liberation Rd, Airport Residential, Accra',
      ghanaCardId: 'GHA-551902831-4',
      identityStatus: 'Verified',
      facilityAssociations: [
        { facilityId: 'mercy-general', facilityName: 'Mercy General Hospital', facilityPatientId: 'MG-20488' }
      ]
    },
    {
      medoraId: 'MED-PAT-010',
      healthId: 'MID-GH-662418',
      name: 'Adjoa Boateng',
      dob: '1991-03-07',
      dobVerified: true,
      age: 35,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+233 20 555 3412',
      email: 'adjoa.boateng@example.com',
      address: '72 Ring Road East, Osu, Accra',
      ghanaCardId: 'GHA-662418902-1',
      identityStatus: 'Verified',
      facilityAssociations: [
        { facilityId: 'korle-bu', facilityName: 'Korle-Bu Specialist Center', facilityPatientId: 'KB-30112' },
        { facilityId: 'mercy-general', facilityName: 'Mercy General Hospital', facilityPatientId: 'MG-20502' }
      ]
    },
    {
      medoraId: 'MED-PAT-011',
      healthId: 'MID-GH-778321',
      name: 'Ibrahim Sulemana',
      dob: null,
      dobVerified: false,
      ageInputMode: 'estimated',
      age: 54,
      ageValue: 54,
      ageUnit: 'Years',
      ageDisplay: '54 Years (Estimated Age)',
      gender: 'Male',
      phone: '+233 55 555 9204',
      email: 'ibrahim.sulemana@example.com',
      address: '11 Spintex Road, Accra',
      ghanaCardId: 'GHA-778321450-8',
      identityStatus: 'Verified',
      facilityAssociations: [
        { facilityId: 'ridge-regional', facilityName: 'Ridge Regional Hospital', facilityPatientId: 'RG-40921' }
      ]
    },
    {
      medoraId: 'MED-PAT-012',
      healthId: 'MID-GH-884210',
      name: 'Priscilla Mensah',
      dob: '1972-11-29',
      dobVerified: true,
      age: 54,
      ageUnit: 'Years',
      gender: 'Female',
      phone: '+233 24 555 4490',
      email: 'priscilla.mensah@example.com',
      address: '30 East Legon Boundary Rd, Accra',
      ghanaCardId: 'GHA-884210945-2',
      identityStatus: 'Verified',
      facilityAssociations: [
        { facilityId: 'mercy-general', facilityName: 'Mercy General Hospital', facilityPatientId: 'MG-20519' }
      ]
    }
  ];

  // 26. Facility Administrator Pricing Catalog (STRICTLY READ-ONLY in Reception Portal)
  const facilityPricingCatalog = {
    facilityId: 'st-jude',
    facilityName: 'St. Jude Medical Center',
    currency: 'GHS',
    lastUpdatedByAdmin: 'Facility Administrator (Admin Portal)',
    billingPolicyNote: 'Demo configurable pricing & daily bed calculation policy. Final production billing, tax, refund & insurance rules are pending client confirmation.',
    outpatientServices: [
      { code: 'OPD-CON-01', category: 'OPD Consultation Fee', description: 'General Doctor Consultation', unitPrice: 150.00 },
      { code: 'OPD-CON-02', category: 'OPD Consultation Fee', description: 'Specialist Doctor Consultation', unitPrice: 250.00 },
      { code: 'OPD-FUP-01', category: 'Follow-up Consultation Fee', description: 'Follow-up Outpatient Consultation', unitPrice: 80.00 },
      { code: 'OPD-BKG-01', category: 'Appointment Booking Fee', description: 'Hospital Appointment Booking Fee', unitPrice: 25.00 },
      { code: 'OPD-TEL-01', category: 'OPD Consultation Fee', description: 'Teleconsultation Session', unitPrice: 120.00 },
      { code: 'OPD-REG-01', category: 'Registration Fee', description: 'New Patient Registration Fee', unitPrice: 50.00 },
      { code: 'OPD-EMR-01', category: 'OPD Consultation Fee', description: 'Emergency Triage Assessment', unitPrice: 180.00 },
      { code: 'OPD-LAB-01', category: 'Laboratory', description: 'Laboratory — Complete Blood Count (CBC)', unitPrice: 85.00 },
      { code: 'OPD-LAB-02', category: 'Laboratory', description: 'Laboratory — Lipid & Metabolic Panel', unitPrice: 140.00 },
      { code: 'OPD-RAD-01', category: 'Radiology', description: 'Radiology — Chest / Limb X-Ray', unitPrice: 180.00 },
      { code: 'OPD-RAD-02', category: 'Radiology', description: 'Radiology — Diagnostic Ultrasound', unitPrice: 240.00 }
    ],
    billingRules: {
      appointmentBookingFeeEnabled: false,
      registrationFeeAppliesToNewPatientsOnly: true,
      allowStandardAndFollowupTogether: false,
      allowPartialOpdPayments: true,
      opdQueuePolicy: {
        requirePaymentBeforeQueue: false,
        allowApprovedCredit: true,
        emergencyAlwaysExempt: true,
        policyNote: 'Emergency visits and approved credit accounts are always exempt; standard OPD queue payment timing follows configured hospital billing rules.'
      }
    },
    receptionCashierConfig: {
      defaultCashier: { name: 'Sarah Boateng', staffId: 'CSH-2026-004', role: 'Reception Cashier' },
      authorizedCashiers: [
        { name: 'Sarah Boateng', staffId: 'CSH-2026-004', role: 'Reception Cashier' },
        { name: 'Olivia Carter', staffId: 'REC-2026-014', role: 'Senior Receptionist (Relieving Cashier)' }
      ],
      paymentCounters: [
        'Reception Counter 1 (OPD Front Desk)',
        'Reception Counter 2 (Express Cashier)',
        'Emergency Triage Counter'
      ],
      defaultCounter: 'Reception Counter 1 (OPD Front Desk)',
      activeShift: {
        shiftId: 'SHF-2026-AM-01',
        label: 'SHF-2026-AM-01 (07:30 AM – 04:30 PM Morning Shift)',
        startedAt: `${today} 07:30 AM`,
        status: 'Open'
      }
    },
    inpatientServices: [
      { code: 'IPD-CON-01', category: 'Consultation', description: 'Inpatient Specialist Round', unitPrice: 120.00 },
      { code: 'IPD-PRC-01', category: 'Procedure', description: 'Minor Inpatient Procedure', unitPrice: 350.00 },
      { code: 'IPD-PRC-02', category: 'Procedure', description: 'Surgical Theatre Procedure', unitPrice: 1200.00 },
      { code: 'IPD-LAB-01', category: 'Laboratory', description: 'Inpatient Comprehensive Lab Panel', unitPrice: 160.00 },
      { code: 'IPD-RAD-01', category: 'Radiology', description: 'Inpatient Portable X-Ray / Imaging', unitPrice: 180.00 },
      { code: 'IPD-RAD-02', category: 'Radiology', description: 'Inpatient CT / Ultrasound Imaging', unitPrice: 280.00 },
      { code: 'IPD-OTH-01', category: 'Nursing & Supplies', description: 'Inpatient Nursing & Consumables Package', unitPrice: 150.00 }
    ],
    bedRates: {
      'General Ward': 180.00,
      'Semi-Private Rooms': 320.00,
      'Private Rooms': 550.00,
      'Emergency / Observation': 280.00
    },
    configuredPaymentMethods: ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer']
  };

  // 27. Doctor-Recommended Admission Requests (Demo Shared Doctor <-> Reception Workflow Structure)
  const admissionRequests = [
    {
      id: 'ADR-2026-101',
      facilityId: 'st-jude',
      sourceAppointmentId: 'APT-102',
      sourceEncounterId: 'ENC-2026-102',
      patientId: 'P-10419',
      patientName: 'David Kim',
      mrn: 'MRN-10419',
      hospitalPatientId: 'ST-10419',
      medoraId: 'MED-PAT-003',
      requestingDoctorId: 'DOC-102',
      requestingDoctorName: 'Dr. Robert Chen',
      department: 'Cardiology',
      admissionType: 'Planned',
      clinicalReason: 'Telemetry monitoring for recurrent paroxysmal atrial fibrillation and medication titration.',
      recommendedWard: 'Semi-Private Rooms — Wing B',
      recommendedWardCategory: 'Semi-Private Rooms',
      expectedDuration: '2–3 Days',
      requestDateTime: `${today} 09:10 AM`,
      status: 'Pending',
      linkedAdmissionId: null,
      sourcePortal: 'Doctor Portal (Demo Record)'
    },
    {
      id: 'ADR-2026-102',
      facilityId: 'st-jude',
      sourceAppointmentId: 'APT-108',
      sourceEncounterId: 'ENC-2026-108',
      patientId: 'P-10933',
      patientName: 'Grace Owusu',
      mrn: 'MRN-10933',
      hospitalPatientId: 'ST-10933',
      medoraId: 'MED-PAT-008',
      requestingDoctorId: 'DOC-104',
      requestingDoctorName: 'Dr. Michael Taylor',
      department: 'Orthopedics',
      admissionType: 'Planned',
      clinicalReason: 'Post-reduction orthopedic splinting observation and inpatient pain control.',
      recommendedWard: 'General Ward — Medical/Surgical',
      recommendedWardCategory: 'General Ward',
      expectedDuration: '2 Days',
      requestDateTime: `${today} 09:40 AM`,
      status: 'Pending',
      linkedAdmissionId: null,
      sourcePortal: 'Doctor Portal (Demo Record)'
    },
    {
      id: 'ADR-2026-103',
      facilityId: 'st-jude',
      sourceAppointmentId: 'APT-104',
      sourceEncounterId: 'ENC-2026-104',
      patientId: 'P-10550',
      patientName: 'Amara Okafor',
      mrn: 'MRN-10550',
      hospitalPatientId: 'ST-10550',
      medoraId: 'MED-PAT-004',
      requestingDoctorId: 'DOC-101',
      requestingDoctorName: 'Dr. Sarah Bennett',
      department: 'General Medicine',
      admissionType: 'Emergency',
      clinicalReason: 'Severe acute allergic reaction — 24-hour inpatient airway and IV corticosteroid monitoring.',
      recommendedWard: 'Acute Observation & Emergency Ward',
      recommendedWardCategory: 'Emergency / Observation',
      expectedDuration: '24 Hours (Observation)',
      requestDateTime: `${today} 10:05 AM`,
      status: 'Pending',
      linkedAdmissionId: null,
      sourcePortal: 'Doctor Portal (Demo Record)'
    }
  ];

  // 28. Doctor-Submitted Patient Transfer Requests (Demo Shared Doctor <-> Reception Workflow Structure)
  const transferRequests = [
    {
      id: 'TRR-2026-201',
      facilityId: 'st-jude',
      admissionId: 'ADM-101',
      patientId: 'P-10602',
      patientName: 'Ethan Brooks',
      mrn: 'MRN-10602',
      hospitalPatientId: 'ST-10602',
      medoraId: 'MED-PAT-005',
      currentWard: 'Acute Observation & Emergency Ward',
      currentRoom: 'Bay 1',
      currentBed: 'EO-401',
      recommendedDestinationWard: 'General Ward — Medical/Surgical',
      recommendedDestinationCategory: 'General Ward',
      recommendedDepartment: 'Cardiology / General Medicine',
      transferReason: 'Cardiac rhythm stabilized in Acute Observation — step-down transfer to General Medical Ward.',
      requestingDoctorId: 'DOC-102',
      requestingDoctorName: 'Dr. Robert Chen',
      requestDateTime: `${today} 09:25 AM`,
      status: 'Pending',
      completedAt: null,
      completedBy: null,
      destinationRoom: null,
      destinationBed: null,
      sourcePortal: 'Doctor Portal (Demo Record)'
    },
    {
      id: 'TRR-2026-202',
      facilityId: 'st-jude',
      admissionId: 'ADM-103',
      patientId: 'P-10382',
      patientName: 'Elena Rostova',
      mrn: 'MRN-10382',
      hospitalPatientId: 'ST-10382',
      medoraId: 'MED-PAT-002',
      currentWard: 'Semi-Private Rooms — Wing B',
      currentRoom: 'Room 201',
      currentBed: 'SP-201',
      recommendedDestinationWard: 'Private Rooms — Executive Wing',
      recommendedDestinationCategory: 'Private Rooms',
      recommendedDepartment: 'Orthopedics',
      transferReason: 'Post-operative orthopedic physiotherapy & quiet private room recovery recommended.',
      requestingDoctorId: 'DOC-104',
      requestingDoctorName: 'Dr. Michael Taylor',
      requestDateTime: `${today} 09:50 AM`,
      status: 'Pending',
      completedAt: null,
      completedBy: null,
      destinationRoom: null,
      destinationBed: null,
      sourcePortal: 'Doctor Portal (Demo Record)'
    }
  ];

  return {
    facilities,
    receptionistProfile,
    departments,
    doctors,
    patients,
    appointments,
    walkins,
    queue,
    queueHistory,
    admissions,
    admissionRequests,
    transferRequests,
    wardsData,
    referrals,
    labAppointments,
    pharmacyOrders,
    carePrograms,
    identityRecords,
    duplicateRecords,
    mergeRequests,
    consentRecords,
    guardians,
    administrativeDocuments,
    legacyScans,
    invoices,
    careProgramBilling,
    packageBilling,
    subscriptionBilling,
    conversations,
    notifications,
    auditLogs,
    clinicalAlerts,
    staffNotifications,
    escalations,
    supportData,
    universalMedoraRegistry,
    facilityPricingCatalog
  };
})();
