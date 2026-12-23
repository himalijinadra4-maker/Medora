/**
 * MEDORA DOCTOR PORTAL — CENTRALIZED FICTIONAL DATASET
 * Fictional demonstration data for 3 healthcare facilities.
 * All clinical data, patient records, and IDs are simulated.
 */

window.MedoraData = (function() {
  'use strict';

  // Centralized Facility Themes & Service Configurations
  // Default MEDOREA Brand Theme is applied to Independent Practice;
  // Associated hospitals use clearly identified demonstration theme configurations.
  const FACILITY_THEMES = {
    'st-jude': {
      isDemoTheme: true,
      themeLabel: 'Concept 03 — Blue-Green Gradient (Default)',
      primary: '#1464C0',
      secondary: '#E8F1FB',
      accent: '#087F78',
      lightAccentBg: '#E6F4F3',
      sidebar: '#082B55',
      activeHighlight: '#0E8A98',
      hover: '#0F52A0',
      border: '#062244',
      focusRing: 'rgba(20, 100, 192, 0.22)'
    },
    'mercy-gen': {
      isDemoTheme: true,
      themeLabel: 'Demonstration Theme (Clinical Teal)',
      primary: '#008B82',
      secondary: '#E8F6F3',
      accent: '#007CC3',
      lightAccentBg: '#EDF6FC',
      sidebar: '#0F4C4B',
      activeHighlight: '#008B82',
      hover: '#145E5C',
      border: '#0A3635',
      focusRing: 'rgba(0, 139, 130, 0.22)'
    },
    'hope-valley': {
      isDemoTheme: true,
      themeLabel: 'Demonstration Theme (Slate Indigo)',
      primary: '#3B62A8',
      secondary: '#EEF3FA',
      accent: '#009B91',
      lightAccentBg: '#E8F6F3',
      sidebar: '#23355E',
      activeHighlight: '#3B62A8',
      hover: '#2E467A',
      border: '#192645',
      focusRing: 'rgba(59, 98, 168, 0.22)'
    },
    'independent-practice': {
      isDemoTheme: false,
      themeLabel: 'Official MEDOREA Default Brand Theme',
      primary: '#1464C0',
      secondary: '#E8F1FB',
      accent: '#087F78',
      lightAccentBg: '#E6F4F3',
      sidebar: '#082B55',
      activeHighlight: '#0E8A98',
      hover: '#0F52A0',
      border: '#062244',
      focusRing: 'rgba(20, 100, 192, 0.22)'
    }
  };

  // Facilities & Private Practice Workspaces
  const facilities = [
    {
      id: 'st-jude',
      name: 'St. Jude Medical Center',
      shortLabel: 'Tertiary',
      type: 'Tertiary Teaching Hospital',
      category: 'Associated Facilities',
      isPrivatePractice: false,
      rpmEnabled: true,
      address: '742 Healthcare Blvd, Chicago, IL 60611',
      phone: '+1 (312) 555-0190',
      activeStatus: true,
      department: 'Cardiovascular & Internal Medicine',
      feeSchedule: {
        inPerson: '$150.00',
        teleconsultation: '$110.00',
        followUp: '$75.00',
        currency: 'USD ($)',
        receptionCollector: 'Olivia Carter (Front Desk Reception)',
        billingPermissions: { canEditFees: false, canCollectPayments: false }
      },
      theme: FACILITY_THEMES['st-jude']
    },
    {
      id: 'mercy-gen',
      name: 'Mercy General Hospital',
      shortLabel: 'Acute',
      type: 'Acute Inpatient Center',
      category: 'Associated Facilities',
      isPrivatePractice: false,
      rpmEnabled: false,
      address: '1050 Mercy Way, Chicago, IL 60614',
      phone: '+1 (312) 555-0240',
      activeStatus: true,
      department: 'Inpatient Medicine & Critical Care',
      feeSchedule: {
        inPerson: '$165.00',
        teleconsultation: '$120.00',
        followUp: '$80.00',
        currency: 'USD ($)',
        receptionCollector: 'Kofi Annan (Reception Billing Desk)',
        billingPermissions: { canEditFees: false, canCollectPayments: false }
      },
      theme: FACILITY_THEMES['mercy-gen']
    },
    {
      id: 'hope-valley',
      name: 'Hope Valley Clinic',
      shortLabel: 'Specialty',
      type: 'Ambulatory Specialty Clinic',
      category: 'Associated Facilities',
      isPrivatePractice: false,
      rpmEnabled: true,
      address: '320 Hope Valley Ave, Evanston, IL 60201',
      phone: '+1 (847) 555-0310',
      activeStatus: true,
      department: 'Specialty Ambulatory Consultations',
      feeSchedule: {
        inPerson: '$135.00',
        teleconsultation: '$95.00',
        followUp: '$65.00',
        currency: 'USD ($)',
        receptionCollector: 'Adwoa Mensah (Specialty Intake Reception)',
        billingPermissions: { canEditFees: false, canCollectPayments: false }
      },
      theme: FACILITY_THEMES['hope-valley']
    },
    {
      id: 'independent-practice',
      name: 'Independent Practice',
      shortLabel: 'Private',
      type: 'Private Outpatient Clinic',
      category: 'Private Practice',
      isPrivatePractice: true,
      rpmEnabled: false,
      address: '410 N Michigan Ave, Suite 820, Chicago, IL 60611',
      phone: '+1 (312) 555-0450',
      activeStatus: true,
      department: 'Private Internal Medicine & Preventive Cardiology',
      feeSchedule: {
        inPerson: '$140.00',
        teleconsultation: '$100.00',
        followUp: '$70.00',
        currency: 'USD ($)',
        receptionCollector: 'Dr. Sarah Bennett (Direct Practice Billing)',
        billingPermissions: { canEditFees: true, canCollectPayments: true, configurableStaffCollection: true }
      },
      theme: FACILITY_THEMES['independent-practice']
    }
  ];

  // Default Doctor Profile (Single Medora Identity across all facilities & private practice)
  const doctorProfile = {
    medoraId: 'MED-DOC-001',
    role: 'Doctor',
    name: 'Dr. Sarah Bennett',
    title: 'Senior Attending Physician',
    license: 'MD-684920-IL',
    registrationNumber: 'MED-IL-2012-9842',
    council: 'Illinois State Medical Board',
    email: 'sarah.bennett@stjude-health.org',
    institutionalEmail: 'sarah.bennett@stjude-health.org',
    phone: '+1 (312) 555-0188',
    professionalPhone: '+1 (312) 555-0188',
    altPhone: '+1 (312) 555-0189',
    dob: '1984-06-18',
    gender: 'Female',
    address: '742 Lake Shore Drive, Apt 14B',
    country: 'United States',
    state: 'Illinois',
    city: 'Chicago',
    specialty: 'Internal Medicine & Preventive Cardiology',
    department: 'Department of Medicine',
    hospital: 'St. Jude Medical Center',
    associatedFacilities: ['st-jude', 'mercy-gen', 'hope-valley', 'independent-practice'],
    qualifications: 'MD (Johns Hopkins), FACP, FACC',
    experience: '14 Years Clinical Practice',
    npi: '1942058319',
    avatar: 'assets/images/dr-sarah-bennett.jpg',
    licenseVerificationStatus: 'Verified',
    medoraVerificationStatus: 'Verified',
    onboardingCompleted: true,
    documents: [
      { id: 'DOC-LIC-01', name: 'Medical License Certificate', fileName: 'Illinois_MD_License_Bennett.pdf', type: 'PDF', status: 'Verified', uploadDate: '2026-01-10' },
      { id: 'DOC-REG-02', name: 'Medical Registration Certificate', fileName: 'State_Board_Registration.pdf', type: 'PDF', status: 'Verified', uploadDate: '2026-01-10' },
      { id: 'DOC-QUAL-03', name: 'Qualification Certificates (MD / FACC)', fileName: 'MD_Diplomas_Certificates.pdf', type: 'PDF', status: 'Verified', uploadDate: '2026-01-10' },
      { id: 'DOC-ID-04', name: 'Identity Verification Document', fileName: 'US_Passport_Verification.pdf', type: 'PDF', status: 'Verified', uploadDate: '2026-01-10' }
    ],
    availability: {
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      hours: '08:00 AM - 05:00 PM',
      startTime: '08:00',
      endTime: '17:00',
      slotDuration: 30,
      inPerson: true,
      telemedicine: true,
      breakStart: '12:30 PM',
      breakEnd: '01:30 PM',
      unavailableDates: ['2026-12-25', '2027-01-01'],
      leaveDates: ['2026-12-24 to 2026-12-26'],
      timeSlots: ['08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM']
    },
    consultationFees: {
      inPerson: '$150.00',
      teleconsultation: '$110.00',
      followUp: '$75.00',
      currency: 'USD ($)',
      applicableFacility: 'St. Jude Medical Center — Inpatient & Ambulatory Services'
    }
  };

  // Facility-specific datasets
  const facilityData = {
    // =========================================================================
    // FACILITY 1: ST. JUDE MEDICAL CENTER
    // =========================================================================
    'st-jude': {
      patients: [
        {
          id: 'P-10294',
          name: 'Marcus Vance',
          age: 58,
          gender: 'Male',
          dob: '1968-04-12',
          bloodGroup: 'O+',
          phone: '+1 (312) 555-2194',
          email: 'marcus.vance@example.com',
          address: '428 Elmwood Ave, Chicago, IL',
          emergencyContact: 'Eleanor Vance (Spouse) - +1 (312) 555-2195',
          conditions: ['Type 2 Diabetes Mellitus', 'Stage 2 Essential Hypertension', 'Mild Chronic Kidney Disease (G2)'],
          allergies: ['Penicillin (Anaphylaxis)', 'Sulfa Drugs (Hives)'],
          tags: ['High Risk', 'Diabetic Care Plan', 'Remote Monitoring'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-01-15',
          ghanaCardId: 'GHA-718294012-3',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Marcus_Vance.png',
            fileType: 'image/png',
            uploadedDate: '2026-01-15',
            uploadedBy: 'Olivia Carter (REC-014)'
          },
          vitals: { bp: '138/86 mmHg', hr: '76 bpm', temp: '98.4 °F', spo2: '97%', bmi: '28.4', bg: '142 mg/dL' },
          medications: [
            { name: 'Metformin HCl', dosage: '1000 mg', freq: 'BID with meals', route: 'Oral' },
            { name: 'Lisinopril', dosage: '20 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Atorvastatin', dosage: '40 mg', freq: 'Once Daily at bedtime', route: 'Oral' }
          ]
        },
        {
          id: 'P-10419',
          name: 'David Kim',
          age: 44,
          gender: 'Male',
          dob: '1982-09-23',
          bloodGroup: 'A+',
          phone: '+1 (312) 555-3819',
          email: 'david.kim@example.com',
          address: '812 Lincoln St, Chicago, IL',
          emergencyContact: 'Grace Kim (Sister) - +1 (312) 555-3820',
          conditions: ['Mixed Hyperlipidemia', 'Mild Intermittent Asthma'],
          allergies: ['Aspirin (Bronchospasm)'],
          tags: ['Routine Follow-up', 'Asthma Action Plan'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-02-10',
          ghanaCardId: 'GHA-109283741-9',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_David_Kim.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2026-02-10',
            uploadedBy: 'Olivia Carter (REC-014)'
          },
          vitals: { bp: '124/80 mmHg', hr: '72 bpm', temp: '98.6 °F', spo2: '99%', bmi: '24.8', bg: '98 mg/dL' },
          medications: [
            { name: 'Rosuvastatin', dosage: '20 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Albuterol HFA Inhaler', dosage: '90 mcg', freq: '2 puffs PRN wheeze', route: 'Inhalation' }
          ]
        },
        {
          id: 'P-10601',
          name: 'Olivia Wilson',
          age: 32,
          gender: 'Female',
          dob: '1994-11-05',
          bloodGroup: 'B+',
          phone: '+1 (312) 555-7401',
          email: 'olivia.wilson@example.com',
          address: '1504 N Clark St, Chicago, IL',
          emergencyContact: 'Mark Wilson (Spouse) - +1 (312) 555-7402',
          conditions: ['Post-total Thyroidectomy', 'Transient Hypocalcemia'],
          allergies: ['No Known Drug Allergies (NKDA)'],
          tags: ['Post-Op Review', 'Endocrine Monitoring'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-03-01',
          ghanaCardId: 'GHA-738291039-5',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Olivia_Wilson.jpg',
            fileType: 'image/jpeg',
            uploadedDate: '2026-03-01',
            uploadedBy: 'Olivia Carter (REC-014)'
          },
          vitals: { bp: '118/74 mmHg', hr: '68 bpm', temp: '98.2 °F', spo2: '98%', bmi: '22.1', bg: '92 mg/dL' },
          medications: [
            { name: 'Levothyroxine', dosage: '112 mcg', freq: 'Once Daily in AM fasting', route: 'Oral' },
            { name: 'Calcitriol', dosage: '0.25 mcg', freq: 'BID', route: 'Oral' },
            { name: 'Calcium Carbonate', dosage: '500 mg', freq: 'TID with meals', route: 'Oral' }
          ]
        },
        {
          id: 'P-10602',
          name: 'Ethan Brooks',
          age: 67,
          gender: 'Male',
          dob: '1959-07-18',
          bloodGroup: 'O-',
          phone: '+1 (312) 555-9002',
          email: 'ethan.brooks@example.com',
          address: '905 W Adams St, Chicago, IL',
          emergencyContact: 'Carol Brooks (Wife) - +1 (312) 555-9003',
          conditions: ['Congestive Heart Failure (NYHA Class II)', 'Atrial Fibrillation', 'CKD Stage 3a'],
          allergies: ['Contrast Dye (Moderate urticaria)'],
          tags: ['Cardiac Care Plan', 'Critical BP Alerts', 'RPM Enrolled'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2025-11-20',
          ghanaCardId: 'GHA-582910481-4',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Ethan_Brooks.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2025-11-20',
            uploadedBy: 'Olivia Carter (REC-014)'
          },
          vitals: { bp: '146/92 mmHg', hr: '84 bpm irregular', temp: '98.5 °F', spo2: '95%', bmi: '30.2', bg: '115 mg/dL' },
          medications: [
            { name: 'Sacubitril/Valsartan (Entresto)', dosage: '24/26 mg', freq: 'BID', route: 'Oral' },
            { name: 'Carvedilol', dosage: '12.5 mg', freq: 'BID', route: 'Oral' },
            { name: 'Apixaban (Eliquis)', dosage: '5 mg', freq: 'BID', route: 'Oral' },
            { name: 'Furosemide', dosage: '40 mg', freq: 'Every morning', route: 'Oral' }
          ]
        },
        {
          id: 'P-10603',
          name: 'Charlotte Reed',
          age: 29,
          gender: 'Female',
          dob: '1997-02-14',
          bloodGroup: 'AB+',
          phone: '+1 (312) 555-6303',
          email: 'charlotte.reed@example.com',
          address: '221 E Walton Pl, Chicago, IL',
          emergencyContact: 'Samuel Reed (Brother) - +1 (312) 555-6304',
          conditions: ['Seropositive Rheumatoid Arthritis', 'Chronic Intractable Migraine'],
          allergies: ['Codeine (Nausea/Vomiting)', 'Latex (Contact dermatitis)'],
          tags: ['Biologic Therapy', 'Specialty Follow-up'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-02-18',
          ghanaCardId: 'GHA-640291834-6',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Charlotte_Reed.png',
            fileType: 'image/png',
            uploadedDate: '2026-02-18',
            uploadedBy: 'Olivia Carter (REC-014)'
          },
          vitals: { bp: '112/70 mmHg', hr: '74 bpm', temp: '98.7 °F', spo2: '99%', bmi: '21.5', bg: '88 mg/dL' },
          medications: [
            { name: 'Methotrexate', dosage: '15 mg', freq: 'Once Weekly', route: 'Oral' },
            { name: 'Folic Acid', dosage: '1 mg', freq: 'Daily except MTX day', route: 'Oral' },
            { name: 'Rimegepant (Nurtec)', dosage: '75 mg', freq: 'PRN acute migraine', route: 'Oral' }
          ]
        },
        {
          id: 'P-10608',
          medoraId: 'MED-PAT-10382',
          mrn: 'MRN-10608',
          name: 'Elena Rostova',
          age: 52,
          gender: 'Female',
          dob: '1974-06-15',
          bloodGroup: 'A-',
          phone: '+1 (312) 555-4082',
          email: 'elena.rostova@example.com',
          address: '710 N Michigan Ave, Chicago, IL',
          emergencyContact: 'Dmitri Rostov (Son) - +1 (312) 555-4083',
          conditions: ['Authorized Local Care Intake'],
          allergies: ['Morphine (Hypotension)', 'Codeine (Pruritus)'],
          tags: ['Cross-Facility Registered', 'Cardiology Continuity'],
          consentStatus: 'Partial Access',
          consentDate: '2026-11-30',
          vitals: { bp: '—', hr: '—', temp: '—', spo2: '—', bmi: '—', bg: '—' },
          medications: [
            { name: 'Ticagrelor (Brilinta)', dosage: '90 mg', freq: 'BID', route: 'Oral' },
            { name: 'Aspirin', dosage: '81 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Atorvastatin', dosage: '80 mg', freq: 'Once Daily at bedtime', route: 'Oral' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            clinicalNotes: 'Restricted',
            notes: 'Restricted',
            consultations: 'Restricted',
            diagnoses: 'Restricted',
            laboratoryReports: 'Restricted',
            labs: 'Restricted',
            imagingReports: 'Restricted',
            treatmentPlans: 'Restricted',
            plans: 'Restricted',
            documents: 'Restricted',
            billing: 'Restricted'
          },
          crossFacilityRegistration: {
            isCrossFacility: true,
            isDemoSynthetic: true,
            universalMedoraId: 'MED-PAT-10382',
            localPatientId: 'P-10608',
            currentFacilityId: 'st-jude',
            currentFacilityName: 'St. Jude Medical Center',
            sourceFacilityId: 'mercy-gen',
            sourceFacilityName: 'Mercy General Hospital',
            registrationStatus: 'Completed',
            registrationConsentId: 'CSR-CF-REG-101',
            registrationConsentStatus: 'Approved',
            clinicalAccessConsentId: 'CSR-CF-CLN-102',
            clinicalAccessConsentStatus: 'Partial Access',
            approvedDataCategories: ['Demographics', 'Medications & Rx Orders'],
            consentPurpose: 'Cross-Facility Specialist Cardiology Consultation',
            consentValidity: '90 Days (Valid until 2027-02-28)',
            consentExpiresAt: '2027-02-28',
            approvalDate: '2026-11-30',
            registeredBy: 'Olivia Carter (Reception Portal)'
          },
          externalRecords: {
            sourceFacilityId: 'mercy-gen',
            sourceFacilityName: 'Mercy General Hospital',
            diagnoses: [
              { code: 'I25.10', description: 'Coronary Artery Disease (CAD)', status: 'Active', recordedAt: 'Mercy General Hospital' },
              { code: 'I21.4', description: 'Post-NSTEMI Surveillance (2025)', status: 'Active', recordedAt: 'Mercy General Hospital' },
              { code: 'E78.00', description: 'Severe Hypercholesterolemia', status: 'Active', recordedAt: 'Mercy General Hospital' }
            ],
            clinicalNotes: [
              { id: 'EXT-PN-MG-1', date: '2026-11-18 10:15 AM', author: 'Dr. Arthur Campbell (Mercy General Hospital)', condition: 'Post-NSTEMI 6-Month Cardiology Evaluation', response: 'Hemodynamically stable on dual antiplatelet therapy and high-intensity statin.', symptoms: 'Denies angina or orthopnea.', observations: 'S1/S2 regular, lungs clear.', attachments: [] }
            ],
            consultations: [
              { id: 'EXT-CNS-MG-1', date: '2026-11-18', time: '09:30 AM', type: 'Cardiology Follow-up (Mercy General Hospital)', chiefComplaint: 'Post-NSTEMI dual antiplatelet follow-up', status: 'Completed' }
            ],
            prescriptions: [
              { id: 'EXT-RX-MG-1', rxCode: 'RX-MG-881', medication: 'Ticagrelor (Brilinta)', dosage: '90 mg BID', route: 'Oral', date: '2026-11-18', status: 'Active', physician: 'Mercy General Cardiology' },
              { id: 'EXT-RX-MG-2', rxCode: 'RX-MG-882', medication: 'Atorvastatin', dosage: '80 mg Nightly', route: 'Oral', date: '2026-11-18', status: 'Active', physician: 'Mercy General Cardiology' }
            ],
            labOrders: [
              { id: 'EXT-LAB-MG-1', testName: 'High-Sensitivity Troponin I & Fasting Lipid Panel (Mercy General)', date: '2026-11-17', priority: 'Routine', status: 'Results Ready', summary: 'hs-TnI < 6 ng/L (Normal); LDL-C 58 mg/dL (At Goal)' }
            ],
            imagingReports: [
              { id: 'EXT-IMG-MG-1', modality: 'Transthoracic Echocardiogram (Mercy General)', procedure: 'Resting LV Function Eval', date: '2026-11-14', status: 'Results Ready', impression: 'LVEF 54%, mild basal inferior hypokinesis.' }
            ],
            treatmentPlans: [
              { id: 'EXT-CP-MG-1', title: 'Secondary Post-NSTEMI Lipid & DAPT Protocol', condition: 'Coronary Artery Disease', progress: 86, assignedDoctor: 'Mercy General Cardiology', goals: ['Maintain LDL < 70 mg/dL', 'Complete 12 months DAPT'] }
            ],
            documents: [
              { id: 'EXT-DOC-MG-1', title: 'Mercy General Coronary Angiography Discharge Report', category: 'Medical Documents', fileName: 'MercyGen_Cath_Summary_ElenaR.pdf', uploadDate: '2026-11-15', uploadedBy: 'Mercy General Health Records', size: '1.4 MB' }
            ]
          }
        }
      ],
      pendingCrossFacilityRegistrations: [
        {
          id: 'CF-REG-901',
          consentRequestId: 'CNS-CF-REG-901',
          patientName: 'Isabella Morgan',
          universalMedoraId: 'MED-PAT-10704',
          sourceFacilityId: 'mercy-gen',
          sourceFacilityName: 'Mercy General Hospital',
          requestingFacilityId: 'st-jude',
          requestingFacilityName: 'St. Jude Medical Center',
          registrationStatus: 'Pending',
          consentStatus: 'Pending Review',
          consentPurpose: 'Cross-Facility Pulmonary Consultation Intake',
          requestedDataCategories: ['Demographics'],
          requestedAt: '2026-12-01 10:15 AM',
          requestedBy: 'Olivia Carter (Reception Portal)'
        }
      ],
      appointments: [
        {
          id: 'APT-1001',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          time: '09:00 AM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Quarterly Diabetic & Hypertensive Evaluation',
          checkInStatus: 'Checked-In',
          consultationStatus: 'In Progress',
          room: 'Exam Room 3B'
        },
        {
          id: 'APT-1002',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          time: '10:15 AM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Congestive Heart Failure Dyspnea Check',
          checkInStatus: 'Checked-In',
          consultationStatus: 'Scheduled',
          room: 'Exam Room 3A'
        },
        {
          id: 'APT-1003',
          patientId: 'P-10419',
          patientName: 'David Kim',
          time: '11:30 AM',
          date: '2026-11-20',
          type: 'Video Consultation',
          reason: 'Statin Tolerability & Lipid Panel Review',
          checkInStatus: 'Waiting Room',
          consultationStatus: 'Scheduled',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1004',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          time: '01:30 PM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Post-Thyroidectomy TSH Titration Review',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Exam Room 3C'
        },
        {
          id: 'APT-1005',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          time: '03:00 PM',
          date: '2026-11-20',
          type: 'Video Consultation',
          reason: 'Rheumatoid Arthritis Flare & Lab Review',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1006',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          time: '04:15 PM',
          date: '2026-11-20',
          type: 'Walk-in Consultation',
          reason: 'Acute Dizziness following medication adjustment',
          checkInStatus: 'Checked-In',
          consultationStatus: 'Scheduled',
          room: 'Triage Room 1'
        },
        {
          id: 'APT-1007',
          patientId: 'P-10419',
          patientName: 'David Kim',
          time: '10:00 AM',
          date: '2026-11-24',
          type: 'Follow-up Consultation',
          reason: 'Asthma Spirometry Evaluation',
          checkInStatus: 'Upcoming',
          consultationStatus: 'Scheduled',
          room: 'Exam Room 3B'
        }
      ],
      consultations: [
        {
          id: 'CNS-201',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          date: '2026-11-20',
          time: '09:00 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Reports mild morning dizziness and thirst over past 5 days.',
          symptoms: 'Patient states fasting blood glucoses have been hovering 140-160 mg/dL. Denies chest pain, palpitations, or orthopnea.',
          history: 'Longstanding T2D and essential hypertension.',
          duration: '5 days',
          soap: {
            subjective: 'Marcus presents for routine follow-up. Complains of intermittent dizziness when standing up rapidly. Notes compliance with Metformin and Lisinopril.',
            objective: 'BP: 138/86 mmHg. HR: 76 bpm. Lungs clear to auscultation bilaterally. Heart: Regular rate and rhythm, no murmurs. Extremities: No peripheral edema. Foot exam reveals intact sensation to 10g monofilament.',
            assessment: '1. Type 2 Diabetes Mellitus with sub-optimal glycemic control (HbA1c pending). 2. Essential hypertension, stage 1 in clinic today. 3. Orthostatic presyncope secondary to mild volume depletion.',
            plan: '1. Check CMP, HbA1c, and microalbumin/Cr ratio today. 2. Continue Metformin 1000mg BID. 3. Recommend hydration; recheck orthostatics in 1 week. 4. RPM glucose and BP log reinforcement.'
          },
          status: 'In Progress'
        },
        {
          id: 'CNS-202',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-10602',
          date: '2026-11-14',
          time: '10:30 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Mild bilateral ankle swelling and exertion shortness of breath.',
          symptoms: 'Patient noticed 3-pound weight increase over 48 hours.',
          history: 'CHF (EF 38%), chronic AFib on Eliquis.',
          duration: '3 days',
          soap: {
            subjective: 'Ethan notices shoes feel tighter and feels winded climbing one flight of stairs. Denies chest tightness or PND.',
            objective: 'BP: 146/92 mmHg, HR: 84 irregular, SpO2: 95% on RA. JVP mildly elevated at 4cm above sternal angle. Trace bilateral lower extremity pitting edema.',
            assessment: 'Acute decompensated heart failure exacerbation, mild, volume overloaded.',
            plan: 'Increase Furosemide to 80mg PO daily for 3 days, then resume 40mg. Monitor weight via connected smart scale. BMP in 5 days.'
          },
          signedBy: 'Dr. Sarah Bennett, MD',
          signedAt: '2026-11-14 11:15 AM',
          status: 'Completed'
        },
        {
          id: 'CNS-203',
          patientId: 'P-10419',
          patientName: 'David Kim',
          mrn: 'MRN-10419',
          date: '2026-11-28',
          time: '02:00 PM',
          type: 'Video Consultation',
          chiefComplaint: 'Scheduled follow-up on lipid panel and statin tolerance.',
          symptoms: 'Denies muscle aches, dark urine, or gastrointestinal upset with Rosuvastatin.',
          history: 'Familial combined hyperlipidemia.',
          duration: '3 months',
          soap: {
            subjective: 'Scheduled encounter. Patient connecting remotely for medication surveillance and dietary compliance check.',
            objective: 'Vitals awaiting clinical intake.',
            assessment: 'Awaiting physician encounter.',
            plan: 'Review fasting lipid panel, liver function, and lifestyle management.'
          },
          status: 'Scheduled'
        },
        {
          id: 'CNS-204',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          mrn: 'MRN-10601',
          date: '2026-11-26',
          time: '11:15 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Draft encounter: Post-op 6-week thyroidectomy follow-up and calcium check.',
          symptoms: 'Reports occasional fingertip tingling when missing afternoon calcium dose.',
          history: 'Total thyroidectomy for multinodular goiter.',
          duration: '6 weeks',
          soap: {
            subjective: 'Draft note in progress: Surgical wound is well healed. No dysphagia or dysphonia.',
            objective: 'Neck scar neat without keloid formation. Chvostek and Trousseau signs negative today. TSH: 1.85 mIU/L, Total Serum Ca: 8.9 mg/dL.',
            assessment: 'Euthyroid state maintained on Levothyroxine 112mcg. Stable calcium homeostasis.',
            plan: 'Taper Calcitriol to 0.25mcg every other day. Recheck serum calcium and ionized calcium in 3 weeks.'
          },
          status: 'Draft'
        },
        {
          id: 'CNS-205',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10603',
          date: '2026-11-22',
          time: '03:30 PM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Bilateral MCP joint morning stiffness lasting > 45 minutes.',
          symptoms: 'Fatigue, low-grade aches in wrists and small joints of both hands.',
          history: 'RA on Methotrexate.',
          duration: '2 weeks',
          cancellationReason: 'Patient called to cancel appointment due to acute out-of-state family emergency. Requested rescheduling for upcoming Thursday morning session.',
          cancelledBy: 'Patient / Reception Coordinator Tyler Brooks',
          cancelledAt: '2026-11-22 01:15 PM',
          status: 'Cancelled'
        },
        {
          id: 'CNS-206',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          date: '2026-10-15',
          time: '09:30 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Quarterly diabetic wellness & metabolic screening visit.',
          symptoms: 'Patient reports stable energy levels, no hypoglycemic events.',
          history: 'T2D for 5 years, well controlled on oral regimen.',
          duration: '3 months',
          soap: {
            subjective: 'Patient reports compliant medication use and daily blood sugar tracking.',
            objective: 'BP: 130/84 mmHg, HR: 74 bpm. Weight: 76 kg. HbA1c: 6.8%. Foot exam normal.',
            assessment: 'Type 2 Diabetes Mellitus with good glycemic control. Controlled hypertension.',
            plan: 'Continue current Metformin and Lisinopril. Schedule next routine visit in 3 months.'
          },
          signedBy: 'Dr. Sarah Bennett, MD',
          signedAt: '2026-10-15 10:15 AM',
          status: 'Completed'
        }
      ],
      prescriptions: [
        {
          id: 'RX-901',
          rxCode: 'RX-SJ-2026-0901',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          date: '2026-11-20',
          medications: [
            { name: 'Metformin HCl ER', strength: '1000 mg', dosage: '1 tablet', freq: 'BID with dinner', route: 'Oral', duration: '90 Days', qty: '180 Tablets', instructions: 'Take with food to minimize GI distress' },
            { name: 'Lisinopril', strength: '20 mg', dosage: '1 tablet', freq: 'Once Daily', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take in the morning with a full glass of water' }
          ],
          safetyReview: 'Passed - No Drug Interactions',
          status: 'Active',
          physicianNotes: 'Patient counseled on hydration and hypoglycemia awareness.'
        },
        {
          id: 'RX-902',
          rxCode: 'RX-SJ-2026-0902',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          date: '2026-11-14',
          medications: [
            { name: 'Furosemide', strength: '40 mg', dosage: '2 tablets (80mg)', freq: 'Once Daily for 3 days, then 1 tablet daily', route: 'Oral', duration: '30 Days', qty: '45 Tablets', instructions: 'Take in the morning. Weigh yourself daily.' }
          ],
          safetyReview: 'Passed - Renal function verified',
          status: 'Active',
          physicianNotes: 'Notify clinic if weight fluctuates > 3 lbs in 24 hours.'
        },
        {
          id: 'RX-903',
          rxCode: 'RX-SJ-2026-0903',
          patientId: 'P-10419',
          patientName: 'David Kim',
          date: '2026-11-10',
          medications: [
            { name: 'Rosuvastatin Calcium', strength: '20 mg', dosage: '1 tablet', freq: 'Once Daily at bedtime', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Avoid excessive grapefruit juice.' }
          ],
          safetyReview: 'Passed - Monitored LFTs normal',
          status: 'Active',
          physicianNotes: 'Repeat lipid panel in 6 months.'
        },
        {
          id: 'RX-904',
          rxCode: 'RX-SJ-2026-0904',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          date: '2026-11-05',
          medications: [
            { name: 'Levothyroxine Sodium', strength: '112 mcg', dosage: '1 tablet', freq: 'Once Daily in AM', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take on an empty stomach at least 30 min before breakfast.' }
          ],
          safetyReview: 'Passed - Endocrine dose verified',
          status: 'Active',
          physicianNotes: 'Maintain brand consistency.'
        },
        {
          id: 'RX-905',
          rxCode: 'RX-SJ-2026-0905',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          date: '2026-11-01',
          medications: [
            { name: 'Methotrexate', strength: '2.5 mg', dosage: '6 tablets (15mg)', freq: 'Once Weekly on Saturdays', route: 'Oral', duration: '30 Days', qty: '24 Tablets', instructions: 'Take with full glass of water. Do not consume alcohol.' },
            { name: 'Folic Acid', strength: '1 mg', dosage: '1 tablet', freq: 'Once Daily (except Saturday)', route: 'Oral', duration: '30 Days', qty: '30 Tablets', instructions: 'Nutritional support for MTX therapy' }
          ],
          safetyReview: 'Passed - Hepatic panel verified',
          status: 'Active',
          physicianNotes: 'Routine CBC and LFT monitoring mandatory every 8 weeks.'
        }
      ],
      labOrders: [
        {
          id: 'LAB-301',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          tests: ['Hemoglobin A1c', 'Comprehensive Metabolic Panel (CMP)', 'Urinary Microalbumin/Creatinine'],
          orderDate: '2026-11-20',
          priority: 'Stat',
          status: 'Results Ready',
          results: [
            { testName: 'Hemoglobin A1c', value: '7.8', unit: '%', range: '< 5.7 (Normal), < 7.0 (Target)', flag: 'Abnormal' },
            { testName: 'Fasting Plasma Glucose', value: '144', unit: 'mg/dL', range: '70 - 99', flag: 'Abnormal' },
            { testName: 'Serum Creatinine', value: '1.28', unit: 'mg/dL', range: '0.74 - 1.35', flag: 'Normal' },
            { testName: 'eGFR', value: '64', unit: 'mL/min/1.73m²', range: '> 60', flag: 'Normal' },
            { testName: 'Microalbumin/Creatinine Ratio', value: '42', unit: 'mg/g', range: '< 30', flag: 'Abnormal' }
          ],
          reviewed: true,
          reportDate: '2026-11-20 11:15 AM'
        },
        {
          id: 'LAB-302',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          tests: ['NT-proBNP', 'Basic Metabolic Panel', 'Serum Digoxin Level'],
          orderDate: '2026-11-19',
          priority: 'Urgent',
          status: 'Results Ready',
          results: [
            { testName: 'NT-proBNP', value: '1840', unit: 'pg/mL', range: '< 450', flag: 'Critical' },
            { testName: 'Serum Potassium', value: '4.4', unit: 'mEq/L', range: '3.5 - 5.0', flag: 'Normal' },
            { testName: 'Serum Sodium', value: '136', unit: 'mEq/L', range: '135 - 145', flag: 'Normal' }
          ],
          reviewed: false,
          reportDate: '2026-11-19 04:30 PM'
        },
        {
          id: 'LAB-303',
          patientId: 'P-10419',
          patientName: 'David Kim',
          tests: ['Lipid Panel with Fractions', 'Hepatic Function Panel (ALT/AST)'],
          orderDate: '2026-11-18',
          priority: 'Routine',
          status: 'Results Ready',
          results: [
            { testName: 'Total Cholesterol', value: '158', unit: 'mg/dL', range: '< 200', flag: 'Normal' },
            { testName: 'LDL Cholesterol', value: '88', unit: 'mg/dL', range: '< 100', flag: 'Normal' },
            { testName: 'HDL Cholesterol', value: '46', unit: 'mg/dL', range: '> 40', flag: 'Normal' },
            { testName: 'Triglycerides', value: '120', unit: 'mg/dL', range: '< 150', flag: 'Normal' }
          ],
          reviewed: true,
          reportDate: '2026-11-18 02:00 PM'
        },
        {
          id: 'LAB-304',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          tests: ['Serum Free T4', 'Ultra-sensitive TSH', 'Ionized Calcium'],
          orderDate: '2026-11-17',
          priority: 'Routine',
          status: 'In Progress',
          results: [],
          reviewed: false,
          reportDate: 'Pending Processing'
        }
      ],
      imagingReports: [
        {
          id: 'IMG-401',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          modality: 'Transthoracic Echocardiogram (TTE)',
          radiologist: 'Dr. Arthur Campbell, MD (Cardiovascular Imaging)',
          date: '2026-11-15',
          findings: 'Moderate left ventricular dilatation with diffuse hypokinesis. LVEF visually estimated at 38%. Mild left atrial enlargement. Trace mitral and tricuspid regurgitation.',
          impression: 'Non-ischemic dilated cardiomyopathy with reduced ejection fraction (HFrEF 38%). No pericardial effusion.',
          status: 'Reviewed',
          imageUrl: 'assets/images/echo-study-sample.jpg'
        },
        {
          id: 'IMG-402',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          modality: 'Chest Radiograph (PA & Lateral)',
          radiologist: 'Dr. Karen Zhao, MD',
          date: '2026-11-12',
          findings: 'Heart size normal. Clear lung fields without focal consolidation, pneumothorax, or pleural effusion. Normal mediastinal contours.',
          impression: 'Normal acute posteroanterior and lateral chest examination.',
          status: 'Reviewed',
          imageUrl: 'assets/images/chest-xray-sample.jpg'
        },
        {
          id: 'IMG-403',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          modality: 'Bilateral Hand & Wrist Digital Radiography',
          radiologist: 'Dr. Karen Zhao, MD',
          date: '2026-11-08',
          findings: 'Slight periarticular osteopenia noted around 2nd and 3rd MCP joints bilaterally. No definite marginal bone erosions or joint space narrowing.',
          impression: 'Early inflammatory arthropathy changes without destructive erosive changes.',
          status: 'Reviewed',
          imageUrl: 'assets/images/hand-xray-sample.jpg'
        }
      ],
      carePlans: [
        {
          id: 'CP-501',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          title: 'Comprehensive Type 2 Diabetes & Cardio-Renal Risk Reduction',
          condition: 'Type 2 Diabetes & Hypertension',
          careTeam: 'Dr. Sarah Bennett (Lead), Nurse Brenda Moore, Dietitian Carla Gomez',
          progress: 68,
          startDate: '2026-01-15',
          nextFollowUp: '2026-12-05',
          goals: 'Target HbA1c < 7.0%, maintain home BP < 130/80 mmHg, daily 30-min walking routine.',
          status: 'Active'
        },
        {
          id: 'CP-502',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          title: 'Heart Failure Guideline-Directed Medical Therapy (GDMT)',
          condition: 'Congestive Heart Failure NYHA II',
          careTeam: 'Dr. Sarah Bennett, Heart Failure Nurse Greg Davis, RPM Coordinator Amy Vance',
          progress: 54,
          startDate: '2026-02-10',
          nextFollowUp: '2026-11-28',
          goals: 'Daily dry weight logging via Smart Scale, sodium intake < 2000mg/day, Entresto titration.',
          status: 'Active'
        },
        {
          id: 'CP-503',
          patientId: 'P-10419',
          patientName: 'David Kim',
          title: 'Atherosclerotic CVD Prevention & Statin Optimization',
          condition: 'Hyperlipidemia',
          careTeam: 'Dr. Sarah Bennett, Nurse Brenda Moore',
          progress: 88,
          startDate: '2026-03-01',
          nextFollowUp: '2027-02-15',
          goals: 'Sustain LDL-C < 70 mg/dL, annual coronary artery calcium score monitoring.',
          status: 'Active'
        },
        {
          id: 'CP-504',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          title: 'Post-Thyroidectomy Hormone Replacement & Calcium Homeostasis',
          condition: 'Post-total Thyroidectomy',
          careTeam: 'Dr. Sarah Bennett, Endocrine Fellow Dr. Julian Ross',
          progress: 92,
          startDate: '2026-04-10',
          nextFollowUp: '2026-12-10',
          goals: 'TSH target 0.5 - 2.0 mIU/L, maintain serum calcium in normal range, wean off calcitriol.',
          status: 'Active'
        }
      ],
      tasks: [
        {
          id: 'TSK-601',
          title: 'Follow up Marcus Vance abnormal microalbumin lab result',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          role: 'Nurse',
          assignee: 'Nurse Brenda Moore, RN',
          dueDate: '2026-11-21',
          dueTime: '02:00 PM',
          priority: 'High',
          status: 'Pending',
          description: 'Call Marcus Vance to discuss today lab results showing microalbuminuria and schedule renal dietician consult.'
        },
        {
          id: 'TSK-602',
          title: 'Review home BP spike log for Ethan Brooks',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          role: 'Allied Health Professional',
          assignee: 'Amy Vance, RPM Care Coordinator',
          dueDate: '2026-11-20',
          dueTime: '05:00 PM',
          priority: 'Urgent',
          status: 'In Progress',
          description: 'Cellular blood pressure monitor logged 156/96 mmHg this morning. Check adherence with Entresto and Carvedilol.'
        },
        {
          id: 'TSK-603',
          title: 'Medication Reconciliation for Charlotte Reed',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          role: 'Clinical Pharmacist',
          assignee: 'Dr. Raymond Patel, PharmD',
          dueDate: '2026-12-06',
          dueTime: '11:00 AM',
          priority: 'Routine',
          status: 'Pending',
          description: 'Perform drug-drug interaction safety screening for potential biologic therapy transition.'
        },
        {
          id: 'TSK-604',
          title: 'Coordinate outpatient Spirometry for David Kim',
          patientId: 'P-10419',
          patientName: 'David Kim',
          role: 'Laboratory Staff',
          assignee: 'Pulmonary Function Lab Team',
          dueDate: '2026-12-06',
          dueTime: '09:30 AM',
          priority: 'Routine',
          status: 'In Progress',
          description: 'Schedule pre and post bronchodilator spirometry ahead of upcoming consultation.'
        },
        {
          id: 'TSK-605',
          title: 'Order repeat TSH and Calcium for Olivia Wilson',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          role: 'Nurse',
          assignee: 'Nurse Brenda Moore, RN',
          dueDate: '2026-11-19',
          dueTime: '04:00 PM',
          priority: 'Routine',
          status: 'Completed',
          description: 'Standing lab requisition sent to outpatient draw station.'
        },
        {
          id: 'TSK-N101',
          taskId: 'TSK-N101',
          isNursingTask: true,
          isDemoSynthetic: true,
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          medoraId: 'MED-PAT-10602',
          mrn: 'MRN-10602',
          admissionId: 'ADM-301',
          wardBedSummary: 'Cardiac Care Unit (CCU) · Room 402 · CCU-B04',
          surgeryId: 'SURG-301',
          facilityId: 'st-jude',
          assignedByDoctorId: 'MED-DOC-001',
          assignedByDoctorName: 'Dr. Sarah Bennett',
          assignedToNurseId: 'NUR-101',
          assignedToNurseName: 'Brenda Moore, RN',
          nurseDepartment: 'Cardiology & Acute Care',
          nurseWard: 'Cardiac Care Unit (CCU)',
          role: 'Nurse',
          assignee: 'Brenda Moore, RN (NUR-101)',
          taskType: 'Pre-operative Preparation',
          taskTitle: 'Pre-operative Preparation for Scheduled Surgery',
          title: 'Pre-operative Preparation for Scheduled Surgery',
          surgeryDetails: {
            procedureName: 'ICD Generator Replacement & Lead Integrity Check',
            surgeryReference: 'SURG-301',
            scheduledDate: '2026-12-05',
            scheduledTime: '08:00 AM',
            operatingTheatre: 'Cardiac OR Suite 2',
            assignedSurgeon: 'Dr. Gregory House, MD'
          },
          instructions: 'Verify patient identity, review anticoagulant hold status with chart orders, record baseline 12-lead ECG and vitals q4h prior to morning transfer.',
          description: 'Verify patient identity, review anticoagulant hold status with chart orders, record baseline 12-lead ECG and vitals q4h prior to morning transfer.',
          additionalNotes: 'Synthetic demonstration nursing task synced schema.',
          checklist: [
            { id: 'chk-1', label: 'Verify patient identity', checkedByDoctor: true, completedByNurse: false, completedAt: null },
            { id: 'chk-2', label: 'Verify surgery consent status', checkedByDoctor: true, completedByNurse: false, completedAt: null },
            { id: 'chk-3', label: 'Record pre-operative vital signs', checkedByDoctor: true, completedByNurse: false, completedAt: null },
            { id: 'chk-4', label: 'Review documented allergies', checkedByDoctor: true, completedByNurse: false, completedAt: null },
            { id: 'chk-5', label: 'Verify prescribed fasting instructions', checkedByDoctor: true, completedByNurse: false, completedAt: null },
            { id: 'chk-6', label: 'Coordinate patient transfer to the operating theatre', checkedByDoctor: true, completedByNurse: false, completedAt: null }
          ],
          priority: 'Urgent',
          dueDate: '2026-12-05',
          dueTime: '06:45 AM',
          assignedAt: '2026-11-30 09:30 AM',
          dueAt: '2026-12-05 06:45 AM',
          status: 'Pending',
          nurseNotes: '',
          acknowledgedAt: null,
          startedAt: null,
          completedAt: null,
          activityHistory: [
            { timestamp: '2026-11-30 09:30 AM', actor: 'Dr. Sarah Bennett (MED-DOC-001)', action: 'Assigned Nursing Task', note: 'Assigned Pre-operative Preparation to Brenda Moore, RN (NUR-101) for SURG-301.' }
          ]
        },
        {
          id: 'TSK-N102',
          taskId: 'TSK-N102',
          isNursingTask: true,
          isDemoSynthetic: true,
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          medoraId: 'MED-PAT-10601',
          mrn: 'MRN-10601',
          admissionId: 'ADM-302',
          wardBedSummary: 'Endocrinology & Metabolic Ward · Room 310 · END-310-A',
          surgeryId: 'SURG-302',
          facilityId: 'st-jude',
          assignedByDoctorId: 'MED-DOC-001',
          assignedByDoctorName: 'Dr. Sarah Bennett',
          assignedToNurseId: 'NUR-102',
          assignedToNurseName: 'Michael Chang, BSN, RN',
          nurseDepartment: 'Surgery & Perioperative Care',
          nurseWard: 'Endocrinology & Metabolic Ward',
          role: 'Nurse',
          assignee: 'Michael Chang, BSN, RN (NUR-102)',
          taskType: 'Post-operative Monitoring',
          taskTitle: 'Post-operative Vital Signs Monitoring',
          title: 'Post-operative Vital Signs Monitoring',
          surgeryDetails: {
            procedureName: 'Total Thyroidectomy Post-Op Neck & Calcium Check',
            surgeryReference: 'SURG-302',
            scheduledDate: '2026-11-29',
            scheduledTime: '09:00 AM',
            operatingTheatre: 'Main OR Suite 4',
            assignedSurgeon: 'Dr. Eric Foreman, MD'
          },
          instructions: 'Monitor BP, HR, SpO2, cervical incision dressing drainage, and Chvostek sign every 2 hours; escalate any stridor or paresthesia immediately.',
          description: 'Monitor BP, HR, SpO2, cervical incision dressing drainage, and Chvostek sign every 2 hours.',
          additionalNotes: 'Synthetic demonstration nursing task synced schema.',
          checklist: [],
          priority: 'High',
          dueDate: '2026-12-04',
          dueTime: '06:00 PM',
          assignedAt: '2026-11-29 01:00 PM',
          dueAt: '2026-12-04 06:00 PM',
          status: 'In Progress',
          nurseNotes: '02:00 PM check: Dressing dry and intact, airway clear, patient tolerating oral calcium carbonate.',
          acknowledgedAt: '2026-11-29 01:12 PM',
          startedAt: '2026-11-29 01:20 PM',
          completedAt: null,
          activityHistory: [
            { timestamp: '2026-11-29 01:00 PM', actor: 'Dr. Sarah Bennett (MED-DOC-001)', action: 'Assigned Nursing Task', note: 'Assigned Post-operative Monitoring to Michael Chang, BSN, RN.' },
            { timestamp: '2026-11-29 01:12 PM', actor: 'Michael Chang, BSN, RN (NUR-102)', action: 'Acknowledged Task', note: 'Accepted handover in Endocrinology Ward.' },
            { timestamp: '2026-11-29 01:20 PM', actor: 'Michael Chang, BSN, RN (NUR-102)', action: 'Started Monitoring', note: 'Initiated q2h post-thyroidectomy vitals and airway checks.' }
          ]
        },
        {
          id: 'TSK-N103',
          taskId: 'TSK-N103',
          isNursingTask: true,
          isDemoSynthetic: true,
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          medoraId: 'MED-PAT-10603',
          mrn: 'MRN-10603',
          admissionId: 'ADM-303',
          wardBedSummary: 'Neurology & Rheumatology Unit · Room 214 · NRU-214-B',
          surgeryId: null,
          facilityId: 'st-jude',
          assignedByDoctorId: 'MED-DOC-001',
          assignedByDoctorName: 'Dr. Sarah Bennett',
          assignedToNurseId: 'NUR-103',
          assignedToNurseName: 'Sarah Jenkins, RN',
          nurseDepartment: 'Neurology & Rheumatology',
          nurseWard: 'Neurology & Rheumatology Unit',
          role: 'Nurse',
          assignee: 'Sarah Jenkins, RN (NUR-103)',
          taskType: 'Wound Dressing',
          taskTitle: 'Scheduled Wound Dressing',
          title: 'Scheduled Wound Dressing',
          surgeryDetails: null,
          instructions: 'Perform sterile IV access site & peripheral catheter dressing inspection and dressing replacement per nursing protocol; document erythema score.',
          description: 'Sterile dressing inspection and replacement for infusion site.',
          additionalNotes: 'Synthetic demonstration nursing task.',
          checklist: [],
          priority: 'Routine',
          dueDate: '2026-12-05',
          dueTime: '02:00 PM',
          assignedAt: '2026-11-30 10:00 AM',
          dueAt: '2026-12-05 02:00 PM',
          status: 'Acknowledged',
          nurseNotes: 'Queued for afternoon bedside rounds.',
          acknowledgedAt: '2026-11-30 10:15 AM',
          startedAt: null,
          completedAt: null,
          activityHistory: [
            { timestamp: '2026-11-30 10:00 AM', actor: 'Dr. Sarah Bennett (MED-DOC-001)', action: 'Assigned Nursing Task', note: 'Assigned Scheduled Wound Dressing to Sarah Jenkins, RN.' },
            { timestamp: '2026-11-30 10:15 AM', actor: 'Sarah Jenkins, RN (NUR-103)', action: 'Acknowledged Task', note: 'Acknowledged at Neurology Unit nursing station.' }
          ]
        },
        {
          id: 'TSK-N104',
          taskId: 'TSK-N104',
          isNursingTask: true,
          isDemoSynthetic: true,
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          medoraId: 'MED-PAT-10294',
          mrn: 'MRN-10294',
          admissionId: null,
          wardBedSummary: 'Outpatient Procedure Suite',
          surgeryId: 'PROC-309',
          facilityId: 'st-jude',
          assignedByDoctorId: 'MED-DOC-001',
          assignedByDoctorName: 'Dr. Sarah Bennett',
          assignedToNurseId: 'NUR-104',
          assignedToNurseName: 'David Jenkins, RN',
          nurseDepartment: 'Perioperative & Recovery',
          nurseWard: 'Surgical Prep & PACU',
          role: 'Nurse',
          assignee: 'David Jenkins, RN (NUR-104)',
          taskType: 'Patient Preparation for Procedure',
          taskTitle: 'Pre-procedure Documentation Verification',
          title: 'Pre-procedure Documentation Verification',
          surgeryDetails: {
            procedureName: 'Exercise Stress Echocardiogram Prep',
            surgeryReference: 'PROC-309',
            scheduledDate: '2026-11-28',
            scheduledTime: '10:30 AM',
            operatingTheatre: 'Non-Invasive Cardiology Lab 1',
            assignedSurgeon: 'Dr. Sarah Bennett'
          },
          instructions: 'Verify signed consent packet, baseline resting vitals, and beta-blocker hold confirmation prior to stress echo.',
          description: 'Verify pre-procedure documentation packet and baseline vitals.',
          additionalNotes: 'Synthetic demonstration completed nursing task.',
          checklist: [],
          priority: 'Routine',
          dueDate: '2026-11-28',
          dueTime: '09:45 AM',
          assignedAt: '2026-11-27 04:15 PM',
          dueAt: '2026-11-28 09:45 AM',
          status: 'Completed',
          nurseNotes: 'Identity verified, consent scanned in EHR, baseline BP 126/78 HR 68 bpm. Cleared for cardiology bay check-in.',
          acknowledgedAt: '2026-11-28 09:05 AM',
          startedAt: '2026-11-28 09:15 AM',
          completedAt: '2026-11-28 09:40 AM',
          activityHistory: [
            { timestamp: '2026-11-27 04:15 PM', actor: 'Dr. Sarah Bennett (MED-DOC-001)', action: 'Assigned Nursing Task', note: 'Assigned to David Jenkins, RN.' },
            { timestamp: '2026-11-28 09:05 AM', actor: 'David Jenkins, RN (NUR-104)', action: 'Acknowledged Task', note: 'Prepared chart.' },
            { timestamp: '2026-11-28 09:40 AM', actor: 'David Jenkins, RN (NUR-104)', action: 'Completed Task', note: 'Consent & baseline vitals documented.' }
          ]
        }
      ],
      nurses: [
        { id: 'NUR-101', name: 'Brenda Moore, RN', facilityId: 'st-jude', department: 'Cardiology & Acute Care', ward: 'Cardiac Care Unit (CCU)', availability: 'On Duty' },
        { id: 'NUR-102', name: 'Michael Chang, BSN, RN', facilityId: 'st-jude', department: 'Surgery & Perioperative Care', ward: 'Endocrinology & Metabolic Ward', availability: 'On Duty' },
        { id: 'NUR-103', name: 'Sarah Jenkins, RN', facilityId: 'st-jude', department: 'Neurology & Rheumatology', ward: 'Neurology & Rheumatology Unit', availability: 'Available' },
        { id: 'NUR-104', name: 'David Jenkins, RN', facilityId: 'st-jude', department: 'Perioperative & Recovery', ward: 'Surgical Prep & PACU', availability: 'Available' }
      ],
      referrals: [
        {
          id: 'REF-701',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          specialty: 'Rheumatology',
          specialist: 'Dr. Katherine Lee, MD',
          facility: 'St. Jude Medical Center - Arthritis Center',
          reason: 'Escalation to biologic therapy for refractory rheumatoid arthritis symptoms.',
          date: '2026-11-15',
          priority: 'High',
          status: 'Accepted',
          type: 'Internal'
        },
        {
          id: 'REF-702',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          specialty: 'Nephrology',
          specialist: 'Dr. Warren Hastings, MD',
          facility: 'St. Jude Kidney Care Institute',
          reason: 'Early diabetic nephropathy evaluation with persistent microalbuminuria.',
          date: '2026-11-18',
          priority: 'Normal',
          status: 'Pending',
          type: 'Internal'
        },
        {
          id: 'REF-703',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          specialty: 'Cardiac Electrophysiology',
          specialist: 'Dr. Sanjay Gupta, MD',
          facility: 'St. Jude Heart & Vascular Institute',
          reason: 'Symptomatic atrial fibrillation rhythm control vs catheter ablation assessment.',
          date: '2026-11-12',
          priority: 'Urgent',
          status: 'Completed',
          type: 'Internal'
        },
        {
          id: 'REF-704',
          patientId: 'P-10419',
          patientName: 'David Kim',
          specialty: 'Pulmonology',
          specialist: 'Dr. Lisa Chen, MD',
          facility: 'Northwest Chest Clinic',
          reason: 'Refractory cough variant asthma assessment.',
          date: '2026-11-04',
          priority: 'Normal',
          status: 'Accepted',
          type: 'External'
        }
      ],
      telemedicine: [
        {
          id: 'TEL-801',
          patientId: 'P-10419',
          patientName: 'David Kim',
          time: '11:30 AM',
          date: '2026-11-20',
          reason: 'Statin Tolerability & Lipid Panel Review',
          waitingStatus: 'Patient Ready in Waiting Room (Connected 6 min ago)',
          status: 'Waiting Room',
          duration: 'Scheduled 20 min',
          patientAvatar: 'assets/images/patient-david-kim.jpg'
        },
        {
          id: 'TEL-802',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          time: '03:00 PM',
          date: '2026-11-20',
          reason: 'Rheumatoid Arthritis Flare & Lab Review',
          waitingStatus: 'Link sent via SMS/Email',
          status: 'Scheduled',
          duration: 'Scheduled 20 min',
          patientAvatar: 'assets/images/patient-charlotte-reed.jpg'
        },
        {
          id: 'TEL-803',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          time: '02:00 PM',
          date: '2026-11-16',
          reason: 'Post-op Calcium Symptom Check',
          waitingStatus: 'Call Completed',
          status: 'Completed',
          duration: '18 min 42 sec',
          patientAvatar: 'assets/images/patient-olivia-wilson.jpg'
        }
      ],
      remoteMonitoring: [
        {
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          condition: 'Type 2 Diabetes Mellitus',
          device: 'Cellular Continuous Glucose Monitor (Dexcom G7)',
          duration: '90-Day Continuous Enrollment (Day 42/90)',
          frequency: 'Continuous / 15-min Auto-Sync',
          latestReading: '142 mg/dL (Target 80-130)',
          lastSync: '18 mins ago',
          status: 'Active',
          alertStatus: 'Mild Elevation',
          history: [
            { date: '2026-11-20 08:30 AM', type: 'Blood Glucose', value: '142 mg/dL', flag: 'High' },
            { date: '2026-11-19 09:00 PM', type: 'Blood Glucose', value: '158 mg/dL', flag: 'High' },
            { date: '2026-11-19 12:45 PM', type: 'Blood Glucose', value: '136 mg/dL', flag: 'Normal' },
            { date: '2026-11-19 07:15 AM', type: 'Blood Glucose', value: '140 mg/dL', flag: 'High' }
          ]
        },
        {
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          condition: 'Congestive Heart Failure NYHA II',
          device: 'Cellular Blood Pressure & Pulse Oximeter (Omron 900)',
          duration: '180-Day Heart Failure Protocol (Day 68/180)',
          frequency: 'Twice Daily (08:00 AM & 08:00 PM)',
          latestReading: '146/92 mmHg, HR 84, SpO2 95%',
          lastSync: '45 mins ago',
          status: 'Active',
          alertStatus: 'Critical BP Elevation',
          history: [
            { date: '2026-11-20 09:15 AM', type: 'Blood Pressure', value: '146/92 mmHg', flag: 'Critical' },
            { date: '2026-11-19 08:00 AM', type: 'Blood Pressure', value: '142/88 mmHg', flag: 'Warning' },
            { date: '2026-11-18 07:45 AM', type: 'Blood Pressure', value: '138/84 mmHg', flag: 'Normal' }
          ]
        },
        {
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          condition: 'Weight & Fluid Retention Monitoring',
          device: 'Cellular Medical Smart Scale (Withings Pro)',
          duration: '180-Day Dry Weight Surveillance',
          frequency: 'Daily Morning Weigh-in',
          latestReading: '188.4 lbs (+3.1 lbs over 48h)',
          lastSync: 'Today at 07:15 AM',
          status: 'Active',
          alertStatus: 'Fluid Alert',
          history: [
            { date: '2026-11-20 07:15 AM', type: 'Body Weight', value: '188.4 lbs', flag: 'Critical' },
            { date: '2026-11-19 07:10 AM', type: 'Body Weight', value: '186.8 lbs', flag: 'Warning' },
            { date: '2026-11-18 07:05 AM', type: 'Body Weight', value: '185.3 lbs', flag: 'Normal' }
          ]
        },
        {
          patientId: 'P-10419',
          patientName: 'David Kim',
          condition: 'Mild Intermittent Asthma & Exercise SpO2',
          device: 'Bluetooth Smart Pulse Oximeter (Nonin 3230)',
          duration: '60-Day Pulmonary Telemetry (Day 24/60)',
          frequency: 'Daily Evening Check',
          latestReading: '99% SpO2, PR 72 bpm',
          lastSync: 'Yesterday at 06:30 PM',
          status: 'Active',
          alertStatus: 'Normal Range',
          history: [
            { date: '2026-11-19 06:30 PM', type: 'Oxygen Saturation', value: '99%', flag: 'Normal' },
            { date: '2026-11-18 06:45 PM', type: 'Oxygen Saturation', value: '98%', flag: 'Normal' }
          ]
        }
      ],
      admissions: [
        {
          id: 'ADM-301',
          facilityId: 'st-jude',
          facilityName: 'St. Jude Medical Center',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-10602',
          admissionType: 'Emergency',
          admissionDate: '2026-11-28',
          admissionDateTime: '2026-11-28 08:40 AM',
          reason: 'Acute decompensated congestive heart failure with dyspnea and volume overload',
          ward: 'Cardiac Care Unit (CCU)',
          room: 'Room 402',
          bedNumber: 'CCU-B04',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '5 Days',
          admissionStatus: 'Under Treatment',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-302',
          facilityId: 'st-jude',
          facilityName: 'St. Jude Medical Center',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          mrn: 'MRN-10601',
          admissionType: 'Planned',
          admissionDate: '2026-11-29',
          admissionDateTime: '2026-11-29 10:15 AM',
          reason: 'Post-thyroidectomy serum calcium & endocrine stabilization',
          ward: 'Endocrinology & Metabolic Ward',
          room: 'Room 310',
          bedNumber: 'END-310-A',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '3 Days',
          admissionStatus: 'Admitted',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-303',
          facilityId: 'st-jude',
          facilityName: 'St. Jude Medical Center',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10603',
          admissionType: 'Emergency',
          admissionDate: '2026-11-30',
          admissionDateTime: '2026-11-30 02:20 PM',
          reason: 'Intractable status migrainosus & acute rheumatoid flare IV infusion protocol',
          ward: 'Neurology & Rheumatology Unit',
          room: 'Room 214',
          bedNumber: 'NRU-214-B',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '3 Days',
          admissionStatus: 'Under Treatment',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-2025-014',
          facilityId: 'st-jude',
          facilityName: 'St. Jude Medical Center',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          admissionType: 'Emergency',
          admissionDate: '2025-03-14',
          admissionDateTime: '2025-03-14 07:10 PM',
          reason: 'Hypertensive urgency with hyperglycemic dehydration',
          ward: 'Medical Telemetry Unit',
          room: 'Room 204',
          bedNumber: 'MED-204-C',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '4 Days',
          admissionStatus: 'Discharged',
          transferStatus: 'None',
          dischargeStatus: 'Discharged',
          transferHistory: [],
          dischargeSummary: {
            id: 'DS-2025-014',
            status: 'Discharged',
            proposedDischargeDate: '2025-03-18',
            finalDiagnosis: 'Hypertensive urgency resolved; Type 2 Diabetes Mellitus optimized',
            reasonForAdmission: 'Hypertensive urgency with hyperglycemic dehydration',
            treatmentSummary: 'IV hydration, antihypertensive titration, and glycemic stabilization over 4 inpatient days.',
            proceduresPerformed: 'Continuous cardiac telemetry and serial metabolic monitoring',
            conditionAtDischarge: 'Stable & Improved',
            dischargeMedications: 'Metformin HCl 1000 mg BID, Lisinopril 20 mg Daily, Atorvastatin 40 mg QHS',
            dischargeInstructions: 'Daily home BP & fasting glucose monitoring; low-sodium diabetic diet.',
            followUpRequirements: 'Outpatient endocrinology & primary cardiology review',
            followUpDate: '2025-03-25',
            approvedBy: 'Dr. Sarah Bennett, MD',
            approvedByMedoraId: 'MED-DOC-001',
            approvedAt: '2025-03-18 11:20 AM'
          }
        }
      ],
      admissionRequests: [],
      transferRequests: [],
      dischargeSummaries: [],
      messages: [
        {
          id: 'MSG-1',
          recipientName: 'Marcus Vance',
          recipientRole: 'Patient (P-10294)',
          category: 'Patients',
          avatar: 'assets/images/patient-marcus-vance.jpg',
          type: 'patient',
          unread: true,
          lastMessage: 'Good morning Dr. Bennett, I took my Metformin with food as instructed and felt much better.',
          timestamp: '08:42 AM',
          history: [
            { sender: 'doctor', text: 'Hello Marcus, checking in on how you tolerated the new Metformin dosing over the weekend?', time: 'Yesterday 04:15 PM' },
            { sender: 'recipient', text: 'Good morning Dr. Bennett, I took my Metformin with food as instructed and felt much better.', time: '08:42 AM' }
          ]
        },
        {
          id: 'MSG-2',
          recipientName: 'Brenda Moore, RN',
          recipientRole: 'Head Clinical Nurse - St. Jude',
          category: 'Nurses',
          avatar: 'assets/images/nurse-brenda-moore.jpg',
          type: 'team',
          unread: true,
          lastMessage: 'Ethan Brooks NT-proBNP came back at 1840. I flagged it on your Clinical Alerts desk.',
          timestamp: '09:10 AM',
          history: [
            { sender: 'recipient', text: 'Dr. Bennett, just notifying you that Mr. Brooks arrived early for his appointment.', time: '08:50 AM' },
            { sender: 'recipient', text: 'Ethan Brooks NT-proBNP came back at 1840. I flagged it on your Clinical Alerts desk.', time: '09:10 AM' }
          ]
        },
        {
          id: 'MSG-3',
          recipientName: 'Dr. Raymond Patel, PharmD',
          recipientRole: 'Clinical Pharmacist',
          category: 'Pharmacy',
          avatar: 'assets/images/pharmacist-raymond-patel.jpg',
          type: 'team',
          unread: false,
          lastMessage: 'All clear on Charlotte Reed Methotrexate liver panel review. Safe to continue current dose.',
          timestamp: 'Yesterday',
          history: [
            { sender: 'doctor', text: 'Ray, could you double check Charlotte Reed latest hepatic panel before she renews MTX?', time: 'Yesterday 09:30 AM' },
            { sender: 'recipient', text: 'All clear on Charlotte Reed Methotrexate liver panel review. Safe to continue current dose.', time: 'Yesterday 01:15 PM' }
          ]
        },
        {
          id: 'MSG-4',
          recipientName: 'David Kim',
          recipientRole: 'Patient (P-10419)',
          category: 'Patients',
          avatar: 'assets/images/patient-david-kim.jpg',
          type: 'patient',
          unread: false,
          lastMessage: 'I am logged into the video room early for our 11:30 AM appointment.',
          timestamp: '11:15 AM',
          history: [
            { sender: 'recipient', text: 'I am logged into the video room early for our 11:30 AM appointment.', time: '11:15 AM' }
          ]
        },
        {
          id: 'MSG-5',
          recipientName: 'Dr. Katherine Lee, MD',
          recipientRole: 'Rheumatology Consultant',
          category: 'Doctors',
          avatar: 'assets/images/doctor-katherine-lee.jpg',
          type: 'team',
          unread: false,
          lastMessage: 'Received referral for Charlotte Reed. My clinic will see her next Tuesday for biologic intake.',
          timestamp: 'Nov 18',
          history: [
            { sender: 'doctor', text: 'Hi Katherine, referred a 29yo female with active RA for biologic evaluation.', time: 'Nov 18 10:00 AM' },
            { sender: 'recipient', text: 'Received referral for Charlotte Reed. My clinic will see her next Tuesday for biologic intake.', time: 'Nov 18 03:20 PM' }
          ]
        },
        {
          id: 'MSG-6',
          recipientName: 'Elena Gomez, MLS',
          recipientRole: 'Senior Clinical Pathologist / Lab Supervisor',
          category: 'Laboratory Staff',
          avatar: '',
          type: 'team',
          unread: true,
          lastMessage: 'STAT repeat Troponin I and Comprehensive Metabolic Panel completed. Critical flags verified.',
          timestamp: '09:45 AM',
          history: [
            { sender: 'doctor', text: 'Elena, can we expedite the repeat electrolyte panel for Brooks in Bed 4?', time: '09:20 AM' },
            { sender: 'recipient', text: 'STAT repeat Troponin I and Comprehensive Metabolic Panel completed. Critical flags verified.', time: '09:45 AM' }
          ]
        },
        {
          id: 'MSG-7',
          recipientName: 'Dr. Arthur Pendelton, MD',
          recipientRole: 'Lead Diagnostic Radiologist',
          category: 'Radiology & Imaging',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Chest X-Ray preliminary read shows mild bilateral perihilar vascular congestion, no focal consolidation.',
          timestamp: '10:05 AM',
          history: [
            { sender: 'doctor', text: 'Dr. Pendelton, requisitioned urgent CXR for acute heart failure surveillance.', time: '09:15 AM' },
            { sender: 'recipient', text: 'Chest X-Ray preliminary read shows mild bilateral perihilar vascular congestion, no focal consolidation.', time: '10:05 AM' }
          ]
        },
        {
          id: 'MSG-8',
          recipientName: 'Maria Santos',
          recipientRole: 'Patient Registration & Front Desk Lead',
          category: 'Reception Staff',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Marcus Vance checked in at intake desk. Consent documentation updated and verified.',
          timestamp: '08:30 AM',
          history: [
            { sender: 'recipient', text: 'Marcus Vance checked in at intake desk. Consent documentation updated and verified.', time: '08:30 AM' }
          ]
        },
        {
          id: 'MSG-9',
          recipientName: 'Angela Martin, MSW',
          recipientRole: 'Complex Chronic Care Coordinator',
          category: 'Care Coordinators',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Enrolled Ethan Brooks in HF Transitional Care Pathway; scheduled weekly home nursing visits.',
          timestamp: 'Yesterday',
          history: [
            { sender: 'doctor', text: 'Angela, please initiate heart failure transition protocol for Ethan Brooks.', time: 'Yesterday 11:00 AM' },
            { sender: 'recipient', text: 'Enrolled Ethan Brooks in HF Transitional Care Pathway; scheduled weekly home nursing visits.', time: 'Yesterday 02:40 PM' }
          ]
        },
        {
          id: 'MSG-10',
          recipientName: 'Derek Thorne',
          recipientRole: 'RPM Biotelemetry Surveillance Specialist',
          category: 'Remote Patient Monitoring Team',
          avatar: '',
          type: 'team',
          unread: true,
          lastMessage: 'Cellular telemetry bridge re-established for Marcus Vance. Transmitting real-time continuous BP and SpO2.',
          timestamp: '07:55 AM',
          history: [
            { sender: 'recipient', text: 'Cellular telemetry bridge re-established for Marcus Vance. Transmitting real-time continuous BP and SpO2.', time: '07:55 AM' }
          ]
        },
        {
          id: 'MSG-11',
          recipientName: 'Dr. Jonathan Miller, DPT',
          recipientRole: 'Lead Physical Therapist',
          category: 'Allied Health Professionals',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Conducted functional mobility evaluation. Patient safe for independent ambulation with baseline assistive device.',
          timestamp: 'Nov 17',
          history: [
            { sender: 'doctor', text: 'Jonathan, please assess functional balance and fall risk before discharge.', time: 'Nov 17 09:00 AM' },
            { sender: 'recipient', text: 'Conducted functional mobility evaluation. Patient safe for independent ambulation with baseline assistive device.', time: 'Nov 17 01:30 PM' }
          ]
        },
        {
          id: 'MSG-12',
          recipientName: 'Eleanor Vance',
          recipientRole: 'Hospital Quality & Clinical Governance Director',
          category: 'Administration',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Annual Joint Commission clinical safety survey preparation briefing scheduled for Friday morning.',
          timestamp: 'Nov 15',
          history: [
            { sender: 'recipient', text: 'Annual Joint Commission clinical safety survey preparation briefing scheduled for Friday morning.', time: 'Nov 15 11:00 AM' }
          ]
        }
      ],
      alerts: [
        {
          id: 'ALT-101',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          type: 'Critical Laboratory Flag',
          description: 'Serum NT-proBNP marked critical at 1,840 pg/mL (Baseline < 450 pg/mL). Patient also reports 3-lb weight gain.',
          severity: 'Critical',
          time: 'Today, 09:10 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-102',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          type: 'Abnormal Remote Blood Pressure',
          description: 'Cellular blood pressure monitor registered systolic spike of 156/92 mmHg at 09:15 AM.',
          severity: 'Critical',
          time: 'Today, 09:18 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-103',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          type: 'Abnormal Laboratory Result',
          description: 'Urinary Microalbumin/Creatinine ratio elevated at 42 mg/g (Reference range < 30 mg/g).',
          severity: 'Warning',
          time: 'Today, 11:15 AM',
          acknowledged: true,
          resolved: false,
          notes: 'Discussed with patient during consultation. Nephrology referral generated.'
        },
        {
          id: 'ALT-104',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          type: 'Electrolyte Surveillance',
          description: 'Serum Ionized Calcium borderline low at 4.2 mg/dL. Calcitriol taper holding.',
          severity: 'Warning',
          time: 'Yesterday, 04:30 PM',
          acknowledged: true,
          resolved: true,
          notes: 'Calcitriol resumed at 0.25mcg BID. Repeat calcium scheduled for Monday.'
        }
      ],
      activities: [
        {
          id: 'AUD-801',
          time: 'Today 09:15 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Started Clinical Consultation',
          module: 'Consultations',
          record: 'CNS-201 (Marcus Vance)',
          status: 'Success',
          details: 'Initiated quarterly diabetes & hypertension consultation for patient Marcus Vance.'
        },
        {
          id: 'AUD-802',
          time: 'Today 09:12 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Acknowledged Critical Alert',
          module: 'Clinical Alerts',
          record: 'ALT-101 (Ethan Brooks)',
          status: 'Success',
          details: 'Acknowledged NT-proBNP critical elevation alert; plan formulated in consultation.'
        },
        {
          id: 'AUD-803',
          time: 'Today 08:30 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Physician Secure Sign-In',
          module: 'Authentication',
          record: 'Session MD-684920-IL',
          status: 'Success',
          details: 'Doctor authenticated into St. Jude Medical Center workspace.'
        },
        {
          id: 'AUD-804',
          time: 'Yesterday 04:20 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Created e-Prescription',
          module: 'Prescriptions',
          record: 'RX-901 (Marcus Vance)',
          status: 'Success',
          details: 'Issued digital prescription for Metformin ER 1000mg and Lisinopril 20mg.'
        },
        {
          id: 'AUD-805',
          time: 'Yesterday 02:45 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Created Diagnostic Order',
          module: 'Diagnostic Orders',
          record: 'LAB-301 (Marcus Vance)',
          status: 'Success',
          details: 'Ordered Stat HbA1c, CMP, and Urinary Microalbumin.'
        },
        {
          id: 'AUD-806',
          time: 'Yesterday 11:30 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Delegated Clinical Task',
          module: 'Tasks & Referrals',
          record: 'TSK-601 (Brenda Moore)',
          status: 'Success',
          details: 'Delegated microalbumin patient follow-up call to Nurse Brenda Moore.'
        },
        {
          id: 'AUD-807',
          time: 'Nov 18 03:30 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Submitted Patient Referral',
          module: 'Tasks & Referrals',
          record: 'REF-701 (Charlotte Reed)',
          status: 'Success',
          details: 'Referred patient Charlotte Reed to Rheumatology for biologic evaluation.'
        },
        {
          id: 'AUD-808',
          time: 'Nov 18 01:00 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Completed Telemedicine Call',
          module: 'Telemedicine',
          record: 'TEL-803 (Olivia Wilson)',
          status: 'Success',
          details: 'Completed 18-minute video follow-up encounter with Olivia Wilson.'
        }
      ]
    },

    // =========================================================================
    // FACILITY 2: MERCY GENERAL HOSPITAL (RPM DISABLED)
    // =========================================================================
    'mercy-gen': {
      patients: [
        {
          id: 'P-10382',
          name: 'Elena Rostova',
          age: 52,
          gender: 'Female',
          dob: '1974-06-15',
          bloodGroup: 'A-',
          phone: '+1 (312) 555-4082',
          email: 'elena.rostova@example.com',
          address: '710 N Michigan Ave, Chicago, IL',
          emergencyContact: 'Dmitri Rostov (Son) - +1 (312) 555-4083',
          conditions: ['Coronary Artery Disease (CAD)', 'Severe Hypercholesterolemia', 'Post-NSTEMI (2025)'],
          allergies: ['Morphine (Hypotension)', 'Codeine (Pruritus)'],
          tags: ['Cardiology Inpatient Follow-up', 'High Risk', 'Dual Antiplatelet'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-01-20',
          ghanaCardId: 'GHA-920184719-1',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Elena_Rostova.png',
            fileType: 'image/png',
            uploadedDate: '2026-01-20',
            uploadedBy: 'Kofi Annan (REC-022)'
          },
          vitals: { bp: '128/82 mmHg', hr: '64 bpm', temp: '98.6 °F', spo2: '98%', bmi: '26.4', bg: '105 mg/dL' },
          medications: [
            { name: 'Ticagrelor (Brilinta)', dosage: '90 mg', freq: 'BID', route: 'Oral' },
            { name: 'Aspirin', dosage: '81 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Atorvastatin', dosage: '80 mg', freq: 'Once Daily at bedtime', route: 'Oral' },
            { name: 'Metoprolol Succinate', dosage: '50 mg', freq: 'Once Daily', route: 'Oral' }
          ]
        },
        {
          id: 'P-10701',
          name: 'James Mitchell',
          age: 61,
          gender: 'Male',
          dob: '1965-08-30',
          bloodGroup: 'O+',
          phone: '+1 (312) 555-8701',
          email: 'james.mitchell@example.com',
          address: '1420 S Halsted St, Chicago, IL',
          emergencyContact: 'Sarah Mitchell (Daughter) - +1 (312) 555-8702',
          conditions: ['Post-PCI Cardiac Rehab', 'Essential Hypertension', 'Mild Peripheral Vascular Disease'],
          allergies: ['Penicillin (Rash)'],
          tags: ['Cardiac Rehab', 'RPM Blood Pressure'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-02-14',
          ghanaCardId: 'GHA-701482910-4',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_James_Mitchell.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2026-02-14',
            uploadedBy: 'Kofi Annan (REC-022)'
          },
          vitals: { bp: '134/84 mmHg', hr: '68 bpm', temp: '98.3 °F', spo2: '97%', bmi: '29.1', bg: '110 mg/dL' },
          medications: [
            { name: 'Clopidogrel', dosage: '75 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Amlodipine', dosage: '5 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Ramipril', dosage: '10 mg', freq: 'Once Daily', route: 'Oral' }
          ]
        },
        {
          id: 'P-10702',
          name: 'Sophia Carter',
          age: 41,
          gender: 'Female',
          dob: '1985-03-12',
          bloodGroup: 'B-',
          phone: '+1 (312) 555-9702',
          email: 'sophia.carter@example.com',
          address: '2300 N Lincoln Park W, Chicago, IL',
          emergencyContact: 'Robert Carter (Husband) - +1 (312) 555-9703',
          conditions: ['Major Depressive Disorder in remission', 'Chronic Migraine with Aura'],
          allergies: ['NKDA'],
          tags: ['Behavioral Health Shared Care'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-03-05',
          ghanaCardId: 'GHA-702918374-8',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Sophia_Carter.jpg',
            fileType: 'image/jpeg',
            uploadedDate: '2026-03-05',
            uploadedBy: 'Kofi Annan (REC-022)'
          },
          vitals: { bp: '116/74 mmHg', hr: '70 bpm', temp: '98.5 °F', spo2: '99%', bmi: '23.0', bg: '94 mg/dL' },
          medications: [
            { name: 'Sertraline', dosage: '100 mg', freq: 'Every morning', route: 'Oral' },
            { name: 'Topiramate', dosage: '50 mg', freq: 'BID', route: 'Oral' }
          ]
        },
        {
          id: 'P-10703',
          name: 'Daniel Harris',
          age: 73,
          gender: 'Male',
          dob: '1953-12-04',
          bloodGroup: 'A+',
          phone: '+1 (312) 555-3703',
          email: 'daniel.harris@example.com',
          address: '505 N Lake Shore Dr, Chicago, IL',
          emergencyContact: 'Patricia Harris (Spouse) - +1 (312) 555-3704',
          conditions: ['COPD GOLD Stage II', 'Atrial Fibrillation (Persistent)', 'Benign Prostatic Hyperplasia'],
          allergies: ['Sulfonamides (Severe rash)'],
          tags: ['Pulmonary Care Plan', 'Anticoagulated', 'Critical RPM SpO2'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2025-10-18',
          ghanaCardId: 'GHA-703519284-2',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Daniel_Harris.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2025-10-18',
            uploadedBy: 'Kofi Annan (REC-022)'
          },
          vitals: { bp: '142/88 mmHg', hr: '78 bpm irregular', temp: '98.4 °F', spo2: '93%', bmi: '25.6', bg: '102 mg/dL' },
          medications: [
            { name: 'Tiotropium (Spiriva Respimat)', dosage: '2.5 mcg', freq: '2 puffs Once Daily', route: 'Inhalation' },
            { name: 'Warfarin Sodium', dosage: '4 mg', freq: 'Once Daily per INR', route: 'Oral' },
            { name: 'Tamsulosin', dosage: '0.4 mg', freq: 'Daily after meal', route: 'Oral' }
          ]
        },
        {
          id: 'P-10704',
          name: 'Isabella Morgan',
          age: 36,
          gender: 'Female',
          dob: '1990-05-22',
          bloodGroup: 'O+',
          phone: '+1 (312) 555-5704',
          email: 'isabella.morgan@example.com',
          address: '1120 W Fullerton Ave, Chicago, IL',
          emergencyContact: 'Claire Morgan (Mother) - +1 (312) 555-5705',
          conditions: ['Systemic Lupus Erythematosus (SLE)', 'Lupus Nephritis Class II'],
          allergies: ['Amoxicillin (Urticaria)'],
          tags: ['Autoimmune Registry', 'Renal Monitoring'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-01-25',
          ghanaCardId: 'GHA-704829103-5',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Isabella_Morgan.png',
            fileType: 'image/png',
            uploadedDate: '2026-01-25',
            uploadedBy: 'Kofi Annan (REC-022)'
          },
          vitals: { bp: '122/78 mmHg', hr: '72 bpm', temp: '98.8 °F', spo2: '98%', bmi: '22.8', bg: '90 mg/dL' },
          medications: [
            { name: 'Hydroxychloroquine (Plaquenil)', dosage: '200 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Prednisone', dosage: '5 mg', freq: 'Every morning', route: 'Oral' }
          ]
        },
        {
          id: 'P-10708',
          medoraId: 'MED-PAT-10294',
          mrn: 'MRN-10708',
          name: 'Marcus Vance',
          age: 58,
          gender: 'Male',
          dob: '1968-04-12',
          bloodGroup: 'O+',
          phone: '+1 (312) 555-2194',
          email: 'marcus.vance@example.com',
          address: '428 Elmwood Ave, Chicago, IL',
          emergencyContact: 'Eleanor Vance (Spouse) - +1 (312) 555-2195',
          conditions: ['Authorized Local Care Intake'],
          allergies: ['Penicillin (Anaphylaxis)', 'Sulfa Drugs (Hives)'],
          tags: ['Cross-Facility Registered', 'Expired Clinical Access'],
          consentStatus: 'Expired',
          consentDate: '2026-08-15',
          vitals: { bp: '—', hr: '—', temp: '—', spo2: '—', bmi: '—', bg: '—' },
          medications: [],
          permissions: {
            demographics: 'Approved',
            medications: 'Expired',
            clinicalNotes: 'Expired',
            notes: 'Expired',
            consultations: 'Expired',
            diagnoses: 'Expired',
            laboratoryReports: 'Expired',
            labs: 'Expired',
            imagingReports: 'Expired',
            treatmentPlans: 'Expired',
            plans: 'Expired',
            documents: 'Expired',
            billing: 'Restricted'
          },
          crossFacilityRegistration: {
            isCrossFacility: true,
            isDemoSynthetic: true,
            universalMedoraId: 'MED-PAT-10294',
            localPatientId: 'P-10708',
            currentFacilityId: 'mercy-gen',
            currentFacilityName: 'Mercy General Hospital',
            sourceFacilityId: 'st-jude',
            sourceFacilityName: 'St. Jude Medical Center',
            registrationStatus: 'Completed',
            registrationConsentId: 'CSR-CF-REG-201',
            registrationConsentStatus: 'Approved',
            clinicalAccessConsentId: 'CSR-CF-CLN-202',
            clinicalAccessConsentStatus: 'Expired',
            approvedDataCategories: ['Demographics'],
            consentPurpose: 'Cross-Facility Cardiology Second Opinion',
            consentValidity: 'Expired on 2026-11-15',
            consentExpiresAt: '2026-11-15',
            approvalDate: '2026-08-15',
            registeredBy: 'Kofi Annan (Mercy Reception Portal)'
          },
          externalRecords: {
            sourceFacilityId: 'st-jude',
            sourceFacilityName: 'St. Jude Medical Center',
            diagnoses: [{ code: 'E11.9', description: 'Type 2 Diabetes Mellitus (St. Jude)', status: 'Active', recordedAt: 'St. Jude Medical Center' }],
            clinicalNotes: [{ id: 'EXT-PN-SJ-1', date: '2026-11-15 10:30 AM', author: 'St. Jude Attending', condition: 'Glycemic Review', response: 'Stable on Metformin.', symptoms: 'None', observations: 'BP 138/86', attachments: [] }],
            consultations: [{ id: 'EXT-CNS-SJ-1', date: '2026-11-15', time: '09:00 AM', type: 'Outpatient Endocrine (St. Jude)', chiefComplaint: 'Diabetes follow-up', status: 'Completed' }],
            prescriptions: [{ id: 'EXT-RX-SJ-1', rxCode: 'RX-SJ-901', medication: 'Metformin HCl', dosage: '1000 mg BID', route: 'Oral', date: '2026-11-15', status: 'Active', physician: 'St. Jude Medical Center' }],
            labOrders: [{ id: 'EXT-LAB-SJ-1', testName: 'HbA1c & Urine Microalbumin (St. Jude)', date: '2026-11-14', priority: 'Routine', status: 'Results Ready', summary: 'HbA1c 7.1%' }],
            imagingReports: [],
            treatmentPlans: [],
            documents: []
          }
        }
      ],
      appointments: [
        {
          id: 'APT-2001',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          time: '09:30 AM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Post-NSTEMI 6-Month Cardiology Re-evaluation',
          checkInStatus: 'Checked-In',
          consultationStatus: 'Scheduled',
          room: 'Clinical Suite 4A'
        },
        {
          id: 'APT-2002',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          time: '10:45 AM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'COPD Exacerbation Follow-up & INR Check',
          checkInStatus: 'Checked-In',
          consultationStatus: 'Scheduled',
          room: 'Clinical Suite 4B'
        },
        {
          id: 'APT-2003',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          time: '01:15 PM',
          date: '2026-11-20',
          type: 'Video Consultation',
          reason: 'Cardiac Rehab Progress & Lipid Panel',
          checkInStatus: 'Waiting Room',
          consultationStatus: 'Scheduled',
          room: 'Telehealth Room B'
        },
        {
          id: 'APT-2004',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          time: '02:30 PM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Lupus Nephritis Proteinuria Assessment',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Clinical Suite 4C'
        },
        {
          id: 'APT-2005',
          patientId: 'P-10702',
          patientName: 'Sophia Carter',
          time: '03:45 PM',
          date: '2026-11-20',
          type: 'Video Consultation',
          reason: 'Migraine Prophylaxis Tolerability Review',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Telehealth Room A'
        },
        {
          id: 'APT-2006',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          time: '11:00 AM',
          date: '2026-11-26',
          type: 'Follow-up Consultation',
          reason: 'High-intensity Statin Liver Safety Review',
          checkInStatus: 'Upcoming',
          consultationStatus: 'Scheduled',
          room: 'Clinical Suite 4A'
        }
      ],
      consultations: [
        {
          id: 'CNS-301',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          date: '2026-11-20',
          time: '09:30 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Reports excellent exercise tolerance in rehab; occasional mild chest wall soreness.',
          symptoms: 'Completed 18 sessions of Phase II cardiac rehabilitation without angina. Denies syncope.',
          history: 'Stented LAD in Nov 2025.',
          duration: '6 months post-event',
          soap: {
            subjective: 'Elena feels strong and walking 2 miles daily. Inquires about planned DAPT duration.',
            objective: 'BP: 128/82 mmHg, HR: 64 bpm regular. S1/S2 normal without rub or gallop. Well healed right radial access site.',
            assessment: '1. Stable CAD status-post LAD stent. 2. Tolerating Ticagrelor and high-dose Atorvastatin well.',
            plan: '1. Continue DAPT (Ticagrelor 90mg BID + Aspirin 81mg) to complete full 12 months. 2. Repeat fasting lipid panel and hs-CRP.'
          },
          status: 'Scheduled'
        },
        {
          id: 'CNS-302',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          date: '2026-11-16',
          time: '11:00 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Persistent morning cough with scant white sputum.',
          symptoms: 'No fever or chills. Using rescue inhaler once weekly.',
          history: 'COPD, chronic AFib.',
          duration: '3 weeks',
          soap: {
            subjective: 'Daniel reports baseline dyspnea on heavy exertion only.',
            objective: 'Chest: Prolonged expiratory phase, faint end-expiratory scattered wheezes. SpO2 93% on ambient air.',
            assessment: 'COPD GOLD II, stable baseline.',
            plan: 'Continue Spiriva Respimat. Refill albuterol. Influenza and RSV vaccines administered today.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-303',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          date: '2026-11-09',
          time: '02:00 PM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Routine 3-month SLE monitoring and hydroxychloroquine eye exam check.',
          symptoms: 'No new facial rash, photosensitivity, or mouth ulcers.',
          history: 'SLE diagnosed 2022.',
          duration: '3 months',
          soap: {
            subjective: 'Isabella completed annual automated visual field (Humphrey 10-2) with normal macula.',
            objective: 'BP 120/76, no joint swelling or synovitis. Normal urinalysis.',
            assessment: 'Quiescent Systemic Lupus Erythematosus.',
            plan: 'Continue Plaquenil 200mg daily. Repeat complement C3/C4 and anti-dsDNA in 6 months.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-304',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          date: '2026-11-02',
          time: '10:00 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Graduation review from Phase II cardiac rehab.',
          symptoms: 'Treadmill stress test reached 9 METs without ischemic ECG changes.',
          history: 'PCI RCA 2026.',
          duration: '12 weeks',
          soap: {
            subjective: 'James is eager to resume light jogging and golf.',
            objective: 'BP 132/80 mmHg, HR 68 bpm. Heart sounds regular.',
            assessment: 'Successful completion of cardiac rehab with excellent functional capacity.',
            plan: 'Transition to Phase III community maintenance exercise. Continue Clopidogrel and Ramipril.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-305',
          patientId: 'P-10702',
          patientName: 'Sophia Carter',
          date: '2026-10-28',
          time: '03:15 PM',
          type: 'Video Consultation',
          chiefComplaint: 'Migraine frequency evaluation.',
          symptoms: 'Migraine attacks reduced from 8 per month down to 2 per month on Topiramate.',
          history: 'Chronic migraine.',
          duration: '6 weeks',
          soap: {
            subjective: 'Sophia is very satisfied with migraine reduction. Reports mild paresthesia in fingers when starting Topiramate, now resolved.',
            objective: 'Patient alert and oriented x 4 over telehealth. Affect pleasant.',
            assessment: 'Well-controlled migraine disorder on low-dose prophylactic Topiramate.',
            plan: 'Refill Topiramate 50mg BID. Follow up in 6 months.'
          },
          status: 'Completed'
        }
      ],
      prescriptions: [
        {
          id: 'RX-910',
          rxCode: 'RX-MG-2026-0910',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          date: '2026-11-20',
          medications: [
            { name: 'Ticagrelor (Brilinta)', strength: '90 mg', dosage: '1 tablet', freq: 'BID with or without food', route: 'Oral', duration: '90 Days', qty: '180 Tablets', instructions: 'Do not stop taking without consulting cardiologist.' },
            { name: 'Atorvastatin Calcium', strength: '80 mg', dosage: '1 tablet', freq: 'Once Daily at bedtime', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'High intensity lipid lowering therapy.' }
          ],
          safetyReview: 'Passed - Verified coronary stent protocol',
          status: 'Active',
          physicianNotes: 'DAPT protection for DES placed in LAD.'
        },
        {
          id: 'RX-911',
          rxCode: 'RX-MG-2026-0911',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          date: '2026-11-15',
          medications: [
            { name: 'Ramipril', strength: '10 mg', dosage: '1 capsule', freq: 'Once Daily', route: 'Oral', duration: '90 Days', qty: '90 Capsules', instructions: 'Take in the morning.' }
          ],
          safetyReview: 'Passed - Electrolytes monitored',
          status: 'Active',
          physicianNotes: 'Cardioprotective ACE inhibitor.'
        },
        {
          id: 'RX-912',
          rxCode: 'RX-MG-2026-0912',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          date: '2026-11-12',
          medications: [
            { name: 'Tiotropium Bromide (Spiriva)', strength: '2.5 mcg/actuation', dosage: '2 puffs', freq: 'Once Daily', route: 'Inhalation', duration: '30 Days', qty: '1 Inhaler (60 actuations)', instructions: 'Inhale at the same time every day.' }
          ],
          safetyReview: 'Passed - Pulmonary dosing verified',
          status: 'Active',
          physicianNotes: 'Maintenance bronchodilator.'
        },
        {
          id: 'RX-913',
          rxCode: 'RX-MG-2026-0913',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          date: '2026-11-09',
          medications: [
            { name: 'Hydroxychloroquine Sulfate', strength: '200 mg', dosage: '1 tablet', freq: 'Once Daily with dinner', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take with food or milk to avoid stomach upset.' }
          ],
          safetyReview: 'Passed - Annual retinal exam on file',
          status: 'Active',
          physicianNotes: 'Baseline autoimmune disease modifier.'
        },
        {
          id: 'RX-914',
          rxCode: 'RX-MG-2026-0914',
          patientId: 'P-10702',
          patientName: 'Sophia Carter',
          date: '2026-10-28',
          medications: [
            { name: 'Topiramate', strength: '50 mg', dosage: '1 tablet', freq: 'BID (morning & night)', route: 'Oral', duration: '60 Days', qty: '120 Tablets', instructions: 'Drink plenty of fluids while taking this medication.' }
          ],
          safetyReview: 'Passed - Prophylaxis indication verified',
          status: 'Active',
          physicianNotes: 'Neurology migraine preventive regimen.'
        }
      ],
      labOrders: [
        {
          id: 'LAB-310',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          tests: ['High-Sensitivity Troponin I', 'Lipid Panel', 'Comprehensive Metabolic Panel'],
          orderDate: '2026-11-20',
          priority: 'Stat',
          status: 'Results Ready',
          results: [
            { testName: 'hs-Troponin I', value: '< 3.0', unit: 'pg/mL', range: '< 14.0', flag: 'Normal' },
            { testName: 'Total Cholesterol', value: '138', unit: 'mg/dL', range: '< 200', flag: 'Normal' },
            { testName: 'LDL-C', value: '54', unit: 'mg/dL', range: '< 70 (Post-ACS target)', flag: 'Normal' }
          ],
          reviewed: true,
          reportDate: '2026-11-20 10:45 AM'
        },
        {
          id: 'LAB-311',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          tests: ['Prothrombin Time (PT) & INR', 'Complete Blood Count (CBC)'],
          orderDate: '2026-11-19',
          priority: 'Urgent',
          status: 'Results Ready',
          results: [
            { testName: 'INR', value: '3.8', unit: 'ratio', range: '2.0 - 3.0 (Target for AFib)', flag: 'Critical' },
            { testName: 'Prothrombin Time', value: '34.2', unit: 'sec', range: '11.0 - 13.5', flag: 'Critical' },
            { testName: 'Hemoglobin', value: '14.1', unit: 'g/dL', range: '13.8 - 17.2', flag: 'Normal' }
          ],
          reviewed: false,
          reportDate: '2026-11-19 03:15 PM'
        },
        {
          id: 'LAB-312',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          tests: ['Complement C3 & C4', 'Anti-dsDNA Antibody', 'Spot Urine Protein/Creatinine'],
          orderDate: '2026-11-18',
          priority: 'Routine',
          status: 'Results Ready',
          results: [
            { testName: 'Complement C3', value: '104', unit: 'mg/dL', range: '90 - 180', flag: 'Normal' },
            { testName: 'Anti-dsDNA', value: 'Negative (< 1:10)', unit: 'titer', range: 'Negative', flag: 'Normal' }
          ],
          reviewed: true,
          reportDate: '2026-11-18 04:00 PM'
        },
        {
          id: 'LAB-313',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          tests: ['Fasting Glucose & HbA1c', 'Creatinine Clearance'],
          orderDate: '2026-11-17',
          priority: 'Routine',
          status: 'In Progress',
          results: [],
          reviewed: false,
          reportDate: 'Pending Processing'
        }
      ],
      imagingReports: [
        {
          id: 'IMG-410',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          modality: 'Coronary Computed Tomography Angiography (CCTA)',
          radiologist: 'Dr. Gregory House, MD',
          date: '2026-11-14',
          findings: 'Patent drug-eluting stent in proximal LAD with no in-stent restenosis. Normal coronary origins. No high-grade stenosis in LCx or RCA.',
          impression: 'Patent left anterior descending stent with preserved distal vessel flow.',
          status: 'Reviewed',
          imageUrl: 'assets/images/ccta-stent-sample.jpg'
        },
        {
          id: 'IMG-411',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          modality: 'High-Resolution Chest CT without Contrast',
          radiologist: 'Dr. Gregory House, MD',
          date: '2026-11-10',
          findings: 'Centrilobular and paraseptal emphysematous changes predominantly in upper lobes. Mild bronchial wall thickening consistent with chronic bronchitis.',
          impression: 'Stable chronic obstructive pulmonary disease without acute infiltrate or mass.',
          status: 'Reviewed',
          imageUrl: 'assets/images/hrct-chest-sample.jpg'
        },
        {
          id: 'IMG-412',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          modality: 'Nuclear Myocardial Perfusion SPECT Stress Study',
          radiologist: 'Dr. Evelyn Adams, MD',
          date: '2026-11-04',
          findings: 'Normal resting and stress tracer uptake throughout anterior, septal, lateral, and inferior walls. LVEF post-stress calculated at 58%.',
          impression: 'No evidence of reversible ischemia or prior myocardial infarction.',
          status: 'Reviewed',
          imageUrl: 'assets/images/spect-scan-sample.jpg'
        }
      ],
      carePlans: [
        {
          id: 'CP-510',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          title: 'Post-ACS Secondary Prevention & Antiplatelet Compliance',
          condition: 'Coronary Artery Disease',
          careTeam: 'Dr. Sarah Bennett, Cardiology Nurse Mark Olsen, Cardiac Rehab Physiologist Terry Vance',
          progress: 75,
          startDate: '2026-01-20',
          nextFollowUp: '2026-12-15',
          goals: 'Complete 36 sessions of cardiac rehab, keep LDL < 55 mg/dL, 100% adherence to Ticagrelor.',
          status: 'Active'
        },
        {
          id: 'CP-511',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          title: 'COPD Exacerbation Prevention & Anticoagulation Safety',
          condition: 'COPD GOLD II & AFib',
          careTeam: 'Dr. Sarah Bennett, Anticoagulation Clinic Nurse Lisa Drake',
          progress: 60,
          startDate: '2026-02-15',
          nextFollowUp: '2026-11-25',
          goals: 'Keep INR in therapeutic 2.0-3.0 window, zero emergency room visits for COPD, nightly pulse oximetry.',
          status: 'Active'
        },
        {
          id: 'CP-512',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          title: 'Lupus Nephritis Long-Term Remission Monitoring',
          condition: 'Systemic Lupus Erythematosus',
          careTeam: 'Dr. Sarah Bennett, Nephrologist Dr. Warren Hastings',
          progress: 82,
          startDate: '2026-03-10',
          nextFollowUp: '2027-01-10',
          goals: 'Maintain urine protein/creatinine < 0.2, annual retinal toxicity exam, sun protection education.',
          status: 'Active'
        },
        {
          id: 'CP-513',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          title: 'Post-Stent Cardiovascular Conditioning',
          condition: 'Post-PCI Rehab',
          careTeam: 'Dr. Sarah Bennett, Rehab Nurse Mark Olsen',
          progress: 90,
          startDate: '2026-04-01',
          nextFollowUp: '2026-12-01',
          goals: 'Maintain home blood pressure < 130/80 mmHg, transition to independent aerobic workout.',
          status: 'Active'
        }
      ],
      tasks: [
        {
          id: 'TSK-610',
          title: 'Daniel Harris Warfarin Dose Adjustment for High INR (3.8)',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          role: 'Clinical Pharmacist',
          assignee: 'Anticoagulation Clinic Pharmacist',
          dueDate: '2026-11-20',
          dueTime: '01:00 PM',
          priority: 'Urgent',
          status: 'Pending',
          description: 'INR resulted 3.8. Hold 1 dose of Warfarin, reduce weekly dose by 10%, repeat INR in 72 hours.'
        },
        {
          id: 'TSK-611',
          title: 'Elena Rostova LDL Target Counseling & Lab Schedule',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          role: 'Nurse',
          assignee: 'Nurse Mark Olsen, RN',
          dueDate: '2026-11-21',
          dueTime: '11:00 AM',
          priority: 'High',
          status: 'In Progress',
          description: 'Review low-cholesterol dietary goals and confirm follow-up lab date.'
        },
        {
          id: 'TSK-612',
          title: 'Schedule Isabella Morgan Annual Retinal Screening',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          role: 'Allied Health Professional',
          assignee: 'Clinical Care Coordinator',
          dueDate: '2026-11-24',
          dueTime: '03:00 PM',
          priority: 'Normal',
          status: 'Pending',
          description: 'Coordinate Humphrey 10-2 visual field exam at ophthalmology clinic.'
        },
        {
          id: 'TSK-613',
          title: 'Order replacement pulse oximeter probe for Daniel Harris',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          role: 'Nurse',
          assignee: 'RPM Logistics Tech',
          dueDate: '2026-11-22',
          dueTime: '04:00 PM',
          priority: 'Normal',
          status: 'In Progress',
          description: 'Send replacement finger probe for cellular remote monitor.'
        },
        {
          id: 'TSK-614',
          title: 'Review James Mitchell Cardiac Rehab discharge summary',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          role: 'Nurse',
          assignee: 'Nurse Laura Gomez, RN',
          dueDate: '2026-11-18',
          dueTime: '02:00 PM',
          priority: 'Routine',
          status: 'Completed',
          description: 'Discharge records archived into patient electronic chart.'
        },
        {
          id: 'TSK-N201',
          taskId: 'TSK-N201',
          isNursingTask: true,
          isDemoSynthetic: true,
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          medoraId: 'MED-PAT-10701',
          mrn: 'MRN-10701',
          admissionId: 'ADM-MG-402',
          wardBedSummary: 'Vascular Step-Down Unit · Room 308 · VSD-308-B',
          surgeryId: 'SURG-MG-401',
          facilityId: 'mercy-gen',
          assignedByDoctorId: 'MED-DOC-001',
          assignedByDoctorName: 'Dr. Sarah Bennett',
          assignedToNurseId: 'NUR-202',
          assignedToNurseName: 'Kevin Brooks, BSN, RN',
          nurseDepartment: 'Vascular & Surgical Services',
          nurseWard: 'Vascular Step-Down Unit',
          role: 'Nurse',
          assignee: 'Kevin Brooks, BSN, RN (NUR-202)',
          taskType: 'Post-operative Monitoring',
          taskTitle: 'Post-PCI Groin Access & Neurovascular Checks',
          title: 'Post-PCI Groin Access & Neurovascular Checks',
          surgeryDetails: {
            procedureName: 'Femoral Vascular Sheath Removal & Access Care',
            surgeryReference: 'SURG-MG-401',
            scheduledDate: '2026-11-29',
            scheduledTime: '11:00 AM',
            operatingTheatre: 'Cath Lab 1',
            assignedSurgeon: 'Dr. Arthur Campbell, MD'
          },
          instructions: 'Check right femoral puncture site for hematoma q1h and document dorsalis pedis pulses bilaterally.',
          description: 'Check femoral puncture site and distal pedal pulses every hour.',
          priority: 'High',
          dueDate: '2026-12-05',
          dueTime: '03:00 PM',
          assignedAt: '2026-11-29 12:30 PM',
          dueAt: '2026-12-05 03:00 PM',
          status: 'Acknowledged',
          nurseNotes: 'Access site flat, no bruit or hematoma.',
          checklist: [],
          activityHistory: [
            { timestamp: '2026-11-29 12:30 PM', actor: 'Dr. Sarah Bennett (MED-DOC-001)', action: 'Assigned Nursing Task', note: 'Assigned to Kevin Brooks, BSN, RN.' }
          ]
        }
      ],
      nurses: [
        { id: 'NUR-201', name: 'Laura Gomez, RN', facilityId: 'mercy-gen', department: 'Cardiovascular & Telemetry', ward: 'Cardiology Telemetry Ward', availability: 'On Duty' },
        { id: 'NUR-202', name: 'Kevin Brooks, BSN, RN', facilityId: 'mercy-gen', department: 'Vascular & Surgical Services', ward: 'Vascular Step-Down Unit', availability: 'Available' },
        { id: 'NUR-203', name: 'Nadia Patel, RN', facilityId: 'mercy-gen', department: 'Pulmonary & Critical Care', ward: 'Pulmonary & Respiratory Care Unit', availability: 'On Duty' }
      ],
      referrals: [
        {
          id: 'REF-710',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          specialty: 'Pulmonology',
          specialist: 'Dr. Kenneth Vance, MD',
          facility: 'Mercy General Pulmonary Associates',
          reason: 'Severe COPD persistent wheezing and baseline nocturnal desaturation.',
          date: '2026-11-14',
          priority: 'High',
          status: 'Accepted',
          type: 'Internal'
        },
        {
          id: 'REF-711',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          specialty: 'Ophthalmology',
          specialist: 'Dr. Rebecca Stern, MD',
          facility: 'Mercy Eye Care Specialists',
          reason: 'Annual screening for chloroquine/hydroxychloroquine retinopathy.',
          date: '2026-11-10',
          priority: 'Normal',
          status: 'Accepted',
          type: 'Internal'
        },
        {
          id: 'REF-712',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          specialty: 'Cardiovascular Surgery',
          specialist: 'Dr. Anthony Silva, MD',
          facility: 'Mercy General Heart Center',
          reason: 'Elective consultation for non-urgent coronary collateral assessment.',
          date: '2026-11-06',
          priority: 'Normal',
          status: 'Pending',
          type: 'Internal'
        },
        {
          id: 'REF-713',
          patientId: 'P-10702',
          patientName: 'Sophia Carter',
          specialty: 'Neurology',
          specialist: 'Dr. Michael Chang, MD',
          facility: 'Chicago Headache & Neurology Center',
          reason: 'Evaluation for anti-CGRP monoclonal antibody if Topiramate side effects emerge.',
          date: '2026-10-30',
          priority: 'Normal',
          status: 'Completed',
          type: 'External'
        }
      ],
      telemedicine: [
        {
          id: 'TEL-810',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          time: '01:15 PM',
          date: '2026-11-20',
          reason: 'Cardiac Rehab Progress & Lipid Panel',
          waitingStatus: 'Patient Ready in Waiting Room',
          status: 'Waiting Room',
          duration: 'Scheduled 20 min',
          patientAvatar: 'assets/images/patient-james-mitchell.jpg'
        },
        {
          id: 'TEL-811',
          patientId: 'P-10702',
          patientName: 'Sophia Carter',
          time: '03:45 PM',
          date: '2026-11-20',
          reason: 'Migraine Prophylaxis Tolerability Review',
          waitingStatus: 'Scheduled Telehealth Appointment',
          status: 'Scheduled',
          duration: 'Scheduled 20 min',
          patientAvatar: 'assets/images/patient-sophia-carter.jpg'
        },
        {
          id: 'TEL-812',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          time: '10:00 AM',
          date: '2026-11-12',
          reason: 'Post-discharge recovery check',
          waitingStatus: 'Encounter Completed',
          status: 'Completed',
          duration: '22 min 10 sec',
          patientAvatar: 'assets/images/patient-elena-rostova.jpg'
        }
      ],
      remoteMonitoring: [],
      admissions: [
        {
          id: 'ADM-MG-401',
          facilityId: 'mercy-gen',
          facilityName: 'Mercy General Hospital',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          mrn: 'MRN-10382',
          admissionType: 'Emergency',
          admissionDate: '2026-11-28',
          admissionDateTime: '2026-11-28 06:50 AM',
          reason: 'Acute coronary syndrome observation and troponin surveillance',
          ward: 'Cardiology Telemetry Ward',
          room: 'Room 501',
          bedNumber: 'CTW-501-A',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '4 Days',
          admissionStatus: 'Under Treatment',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-MG-402',
          facilityId: 'mercy-gen',
          facilityName: 'Mercy General Hospital',
          patientId: 'P-10701',
          patientName: 'James Mitchell',
          mrn: 'MRN-10701',
          admissionType: 'Planned',
          admissionDate: '2026-11-29',
          admissionDateTime: '2026-11-29 09:00 AM',
          reason: 'Post-PCI vascular access & blood pressure titration monitoring',
          ward: 'Vascular Step-Down Unit',
          room: 'Room 308',
          bedNumber: 'VSD-308-B',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '2 Days',
          admissionStatus: 'Admitted',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-MG-403',
          facilityId: 'mercy-gen',
          facilityName: 'Mercy General Hospital',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          mrn: 'MRN-10703',
          admissionType: 'Emergency',
          admissionDate: '2026-11-30',
          admissionDateTime: '2026-11-30 11:30 AM',
          reason: 'Acute COPD exacerbation with hypoxemia & rate-controlled AFib',
          ward: 'Pulmonary & Respiratory Care Unit',
          room: 'Room 219',
          bedNumber: 'PRU-219-A',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '4 Days',
          admissionStatus: 'Under Treatment',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        }
      ],
      admissionRequests: [],
      transferRequests: [],
      dischargeSummaries: [],
      messages: [
        {
          id: 'MSG-11',
          recipientName: 'Elena Rostova',
          recipientRole: 'Patient (P-10382)',
          avatar: 'assets/images/patient-elena-rostova.jpg',
          type: 'patient',
          unread: false,
          lastMessage: 'Thank you Dr. Bennett! I will see you at 09:30 AM today.',
          timestamp: '08:15 AM',
          history: [
            { sender: 'doctor', text: 'Good morning Elena, looking forward to reviewing your rehab progress today.', time: '08:00 AM' },
            { sender: 'recipient', text: 'Thank you Dr. Bennett! I will see you at 09:30 AM today.', time: '08:15 AM' }
          ]
        },
        {
          id: 'MSG-12',
          recipientName: 'Mark Olsen, RN',
          recipientRole: 'Cardiac Care Unit Charge Nurse',
          avatar: 'assets/images/nurse-mark-olsen.jpg',
          type: 'team',
          unread: true,
          lastMessage: 'Daniel Harris INR alert is active. His INR is 3.8. Should I hold today Warfarin?',
          timestamp: '09:05 AM',
          history: [
            { sender: 'recipient', text: 'Daniel Harris INR alert is active. His INR is 3.8. Should I hold today Warfarin?', time: '09:05 AM' }
          ]
        },
        {
          id: 'MSG-13',
          recipientName: 'Daniel Harris',
          recipientRole: 'Patient (P-10703)',
          avatar: 'assets/images/patient-daniel-harris.jpg',
          type: 'patient',
          unread: false,
          lastMessage: 'My wife is driving me in for my 10:45 appointment.',
          timestamp: '09:20 AM',
          history: [
            { sender: 'recipient', text: 'My wife is driving me in for my 10:45 appointment.', time: '09:20 AM' }
          ]
        },
        {
          id: 'MSG-14',
          recipientName: 'Dr. Kenneth Vance, MD',
          recipientRole: 'Pulmonology Attending',
          avatar: 'assets/images/doctor-kenneth-vance.jpg',
          type: 'team',
          unread: false,
          lastMessage: 'Reviewed Daniel Harris spirometry. I agree with escalating to LAMA/LABA dual inhaler.',
          timestamp: 'Nov 17',
          history: [
            { sender: 'recipient', text: 'Reviewed Daniel Harris spirometry. I agree with escalating to LAMA/LABA dual inhaler.', time: 'Nov 17 04:30 PM' }
          ]
        },
        {
          id: 'MSG-15',
          recipientName: 'James Mitchell',
          recipientRole: 'Patient (P-10701)',
          avatar: 'assets/images/patient-james-mitchell.jpg',
          type: 'patient',
          unread: false,
          lastMessage: 'Ready for the 1:15 PM video visit.',
          timestamp: '11:00 AM',
          history: [
            { sender: 'recipient', text: 'Ready for the 1:15 PM video visit.', time: '11:00 AM' }
          ]
        }
      ],
      alerts: [
        {
          id: 'ALT-201',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          type: 'Critical Anticoagulation Alert',
          description: 'INR flagged critical high at 3.8 (Target range 2.0 - 3.0). Increased risk of hemorrhage.',
          severity: 'Critical',
          time: 'Today, 09:00 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-202',
          patientId: 'P-10703',
          patientName: 'Daniel Harris',
          type: 'RPM Desaturation Flag',
          description: 'Continuous pulse oximeter dropped to 91% SpO2 on ambient air at 09:30 AM.',
          severity: 'Critical',
          time: 'Today, 09:32 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-203',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          type: 'High-Risk Medication Protocol',
          description: 'Ticagrelor 6-month safety review required for dual antiplatelet continuation.',
          severity: 'Warning',
          time: 'Yesterday, 02:00 PM',
          acknowledged: true,
          resolved: false,
          notes: 'DAPT continuation confirmed in clinical encounter today.'
        },
        {
          id: 'ALT-204',
          patientId: 'P-10704',
          patientName: 'Isabella Morgan',
          type: 'Preventive Screening Due',
          description: 'Annual ophthalmology retinal toxicity evaluation overdue by 14 days.',
          severity: 'Warning',
          time: 'Nov 17, 10:00 AM',
          acknowledged: true,
          resolved: true,
          notes: 'Referral REF-711 scheduled with Dr. Stern.'
        }
      ],
      activities: [
        {
          id: 'AUD-820',
          time: 'Today 09:30 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Opened Patient Health Record',
          module: 'Patients',
          record: 'P-10382 (Elena Rostova)',
          status: 'Success',
          details: 'Accessed electronic health record and coronary imaging reports.'
        },
        {
          id: 'AUD-821',
          time: 'Today 09:08 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Generated Anticoagulation Task',
          module: 'Tasks & Referrals',
          record: 'TSK-610 (Daniel Harris)',
          status: 'Success',
          details: 'Delegated urgent Warfarin dose reduction for critical INR 3.8.'
        },
        {
          id: 'AUD-822',
          time: 'Today 08:15 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Facility Switched',
          module: 'Facility Management',
          record: 'Mercy General Hospital',
          status: 'Success',
          details: 'Doctor switched active workspace to Mercy General Hospital.'
        },
        {
          id: 'AUD-823',
          time: 'Nov 19 04:45 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Issued e-Prescription',
          module: 'Prescriptions',
          record: 'RX-910 (Elena Rostova)',
          status: 'Success',
          details: 'Prescribed Ticagrelor 90mg BID and Atorvastatin 80mg daily.'
        },
        {
          id: 'AUD-824',
          time: 'Nov 18 02:15 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Reviewed Diagnostic Lab',
          module: 'Diagnostic Orders',
          record: 'LAB-312 (Isabella Morgan)',
          status: 'Success',
          details: 'Verified negative anti-dsDNA and normal C3/C4 complement levels.'
        },
        {
          id: 'AUD-825',
          time: 'Nov 16 11:30 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Completed In-Person Visit',
          module: 'Consultations',
          record: 'CNS-302 (Daniel Harris)',
          status: 'Success',
          details: 'Documented SOAP note for stable COPD encounter.'
        },
        {
          id: 'AUD-826',
          time: 'Nov 14 01:20 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Created Care Plan',
          module: 'Care Management',
          record: 'CP-510 (Elena Rostova)',
          status: 'Success',
          details: 'Enrolled patient in Post-ACS Secondary Prevention Care Plan.'
        },
        {
          id: 'AUD-827',
          time: 'Nov 12 10:25 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Completed Telemedicine Encounter',
          module: 'Telemedicine',
          record: 'TEL-812 (Elena Rostova)',
          status: 'Success',
          details: 'Finished 22-minute virtual consultation.'
        }
      ]
    },

    // =========================================================================
    // FACILITY 3: HOPE VALLEY CLINIC (RPM ENABLED)
    // =========================================================================
    'hope-valley': {
      patients: [
        {
          id: 'P-10550',
          name: 'Amara Okafor',
          age: 47,
          gender: 'Female',
          dob: '1979-01-19',
          bloodGroup: 'O+',
          phone: '+1 (847) 555-6550',
          email: 'amara.okafor@example.com',
          address: '815 Ridge Ave, Evanston, IL',
          emergencyContact: 'Chidi Okafor (Spouse) - +1 (847) 555-6551',
          conditions: ['Diabetic Nephropathy Stage 2', 'Essential Hypertension', 'Vitamin D Deficiency'],
          allergies: ['Sulfa Antibiotics (Severe Exanthema)'],
          tags: ['Diabetic Nephropathy', 'Ambulatory Special Care', 'RPM Connected'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-02-01',
          ghanaCardId: 'GHA-382910482-0',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Amara_Okafor.png',
            fileType: 'image/png',
            uploadedDate: '2026-02-01',
            uploadedBy: 'Adwoa Mensah (REC-031)'
          },
          vitals: { bp: '136/82 mmHg', hr: '72 bpm', temp: '98.5 °F', spo2: '98%', bmi: '27.3', bg: '128 mg/dL' },
          medications: [
            { name: 'Empagliflozin (Jardiance)', dosage: '10 mg', freq: 'Once Daily in AM', route: 'Oral' },
            { name: 'Losartan Potassium', dosage: '50 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Ergocalciferol (Vitamin D2)', dosage: '50,000 IU', freq: 'Once Weekly', route: 'Oral' }
          ]
        },
        {
          id: 'P-10801',
          name: 'Noah Anderson',
          age: 39,
          gender: 'Male',
          dob: '1987-10-14',
          bloodGroup: 'B+',
          phone: '+1 (847) 555-7801',
          email: 'noah.anderson@example.com',
          address: '1602 Central St, Evanston, IL',
          emergencyContact: 'Rachel Anderson (Wife) - +1 (847) 555-7802',
          conditions: ['Obstructive Sleep Apnea (Severe)', 'Metabolic Syndrome', 'Mild Non-alcoholic Fatty Liver'],
          allergies: ['Erythromycin (GI toxicity)'],
          tags: ['CPAP Compliance', 'Weight Management'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-02-15',
          ghanaCardId: 'GHA-801928374-1',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Noah_Anderson.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2026-02-15',
            uploadedBy: 'Adwoa Mensah (REC-031)'
          },
          vitals: { bp: '138/88 mmHg', hr: '78 bpm', temp: '98.6 °F', spo2: '96%', bmi: '33.5', bg: '112 mg/dL' },
          medications: [
            { name: 'Semaglutide (Wegovy)', dosage: '1.0 mg', freq: 'Once Weekly subcutaneous', route: 'SubQ' }
          ]
        },
        {
          id: 'P-10802',
          name: 'Mia Thompson',
          age: 25,
          gender: 'Female',
          dob: '1999-04-08',
          bloodGroup: 'A+',
          phone: '+1 (847) 555-8802',
          email: 'mia.thompson@example.com',
          address: '920 Chicago Ave, Evanston, IL',
          emergencyContact: 'Laura Thompson (Mother) - +1 (847) 555-8803',
          conditions: ['Iron Deficiency Anemia', 'Gastroesophageal Reflux Disease (GERD)'],
          allergies: ['NKDA'],
          tags: ['Young Adult Clinic', 'Nutrition Follow-up'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-03-01',
          ghanaCardId: 'GHA-802193847-3',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Mia_Thompson.jpg',
            fileType: 'image/jpeg',
            uploadedDate: '2026-03-01',
            uploadedBy: 'Adwoa Mensah (REC-031)'
          },
          vitals: { bp: '114/72 mmHg', hr: '82 bpm', temp: '98.4 °F', spo2: '99%', bmi: '20.8', bg: '86 mg/dL' },
          medications: [
            { name: 'Ferrous Sulfate', dosage: '325 mg (65mg elemental iron)', freq: 'Once Daily with orange juice', route: 'Oral' },
            { name: 'Famotidine', dosage: '20 mg', freq: 'At bedtime PRN', route: 'Oral' }
          ]
        },
        {
          id: 'P-10803',
          name: 'Liam Walker',
          age: 50,
          gender: 'Male',
          dob: '1976-08-19',
          bloodGroup: 'AB-',
          phone: '+1 (847) 555-9803',
          email: 'liam.walker@example.com',
          address: '2110 Orrington Ave, Evanston, IL',
          emergencyContact: 'Jessica Walker (Spouse) - +1 (847) 555-9804',
          conditions: ['Impaired Fasting Glucose (Pre-diabetes)', 'Primary Knee Osteoarthritis'],
          allergies: ['Ibuprofen (Gastritis)'],
          tags: ['Preventive Health', 'Physical Therapy'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-01-10',
          ghanaCardId: 'GHA-803748291-6',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Liam_Walker.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2026-01-10',
            uploadedBy: 'Adwoa Mensah (REC-031)'
          },
          vitals: { bp: '126/80 mmHg', hr: '70 bpm', temp: '98.3 °F', spo2: '98%', bmi: '27.9', bg: '106 mg/dL' },
          medications: [
            { name: 'Acetaminophen Extra Strength', dosage: '500 mg', freq: 'TID PRN joint pain', route: 'Oral' }
          ]
        },
        {
          id: 'P-10804',
          name: 'Ava Robinson',
          age: 64,
          gender: 'Female',
          dob: '1962-03-27',
          bloodGroup: 'O+',
          phone: '+1 (847) 555-1804',
          email: 'ava.robinson@example.com',
          address: '1404 Forest Ave, Evanston, IL',
          emergencyContact: 'Thomas Robinson (Son) - +1 (847) 555-1805',
          conditions: ['Postmenopausal Osteoporosis', 'Primary Hypothyroidism'],
          allergies: ['Penicillin (Hives)'],
          tags: ['Bone Health', 'Endocrine Monitoring'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2025-12-05',
          ghanaCardId: 'GHA-804920183-9',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Ava_Robinson.png',
            fileType: 'image/png',
            uploadedDate: '2025-12-05',
            uploadedBy: 'Adwoa Mensah (REC-031)'
          },
          vitals: { bp: '124/76 mmHg', hr: '66 bpm', temp: '98.1 °F', spo2: '98%', bmi: '23.4', bg: '95 mg/dL' },
          medications: [
            { name: 'Alendronate Sodium (Fosamax)', dosage: '70 mg', freq: 'Once Weekly on Sunday AM', route: 'Oral' },
            { name: 'Levothyroxine Sodium', dosage: '75 mcg', freq: 'Once Daily fasting', route: 'Oral' },
            { name: 'Calcium + Vitamin D3', dosage: '600mg/400IU', freq: 'Daily with lunch', route: 'Oral' }
          ]
        }
      ],
      appointments: [
        {
          id: 'APT-3001',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          time: '08:30 AM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Diabetic Nephropathy & Jardiance Tolerance Review',
          checkInStatus: 'Checked-In',
          consultationStatus: 'Scheduled',
          room: 'Consult Room 101'
        },
        {
          id: 'APT-3002',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          time: '10:00 AM',
          date: '2026-11-20',
          type: 'Video Consultation',
          reason: 'CPAP Telemetry Data & Weight Loss Review',
          checkInStatus: 'Waiting Room',
          consultationStatus: 'Scheduled',
          room: 'Telehealth Room C'
        },
        {
          id: 'APT-3003',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          time: '11:15 AM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Ferritin & Iron Deficiency Re-evaluation',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Consult Room 102'
        },
        {
          id: 'APT-3004',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          time: '02:00 PM',
          date: '2026-11-20',
          type: 'In-Person Consultation',
          reason: 'Bilateral Knee Osteoarthritis Pain Management',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Consult Room 103'
        },
        {
          id: 'APT-3005',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          time: '03:30 PM',
          date: '2026-11-20',
          type: 'Video Consultation',
          reason: 'DEXA Bone Density Scan Discussion',
          checkInStatus: 'Pending Arrival',
          consultationStatus: 'Scheduled',
          room: 'Telehealth Room C'
        },
        {
          id: 'APT-3006',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          time: '09:00 AM',
          date: '2026-11-27',
          type: 'Follow-up Consultation',
          reason: 'Renal Function & Serum Potassium Check',
          checkInStatus: 'Upcoming',
          consultationStatus: 'Scheduled',
          room: 'Consult Room 101'
        }
      ],
      consultations: [
        {
          id: 'CNS-401',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          date: '2026-11-20',
          time: '08:30 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Follow-up on kidney function and Jardiance therapy initiation.',
          symptoms: 'Patient reports mild polyuria initially, now adapted. Denies urinary urgency or dysuria.',
          history: 'T2D for 8 years, early microalbuminuria.',
          duration: '4 weeks',
          soap: {
            subjective: 'Amara is tolerating Jardiance 10mg without genital mycotic symptoms or hypoglycemia.',
            objective: 'BP: 136/82 mmHg, HR 72 bpm. Heart and lungs benign. No peripheral edema.',
            assessment: '1. Diabetic nephropathy with stable eGFR. 2. Well tolerated SGLT2 inhibitor therapy.',
            plan: '1. Check renal panel and urine albumin in 3 months. 2. Maintain Losartan 50mg daily for renal protection.'
          },
          status: 'Scheduled'
        },
        {
          id: 'CNS-402',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          date: '2026-11-15',
          time: '10:30 AM',
          type: 'Video Consultation',
          chiefComplaint: 'Review of CPAP nightly usage and weight loss goal.',
          symptoms: 'Airway pressure titration 10 cmH2O. Daytime somnolence significantly improved.',
          history: 'Severe OSA (AHI 34), obesity.',
          duration: '8 weeks',
          soap: {
            subjective: 'Noah reports using CPAP mask 6.8 hours per night. Lost 7 lbs on lifestyle changes.',
            objective: 'Telemetry indicates residual AHI down to 2.4/hour, 92% mask seal compliance.',
            assessment: 'Severe OSA successfully managed on nocturnal APAP.',
            plan: 'Continue current CPAP settings. Reinforce dietary caloric restriction.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-403',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          date: '2026-11-08',
          time: '01:30 PM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Persistent fatigue and brittle nails.',
          symptoms: 'Denies melena, hematochezia, or heavy menstrual bleeding.',
          history: 'Iron deficiency anemia.',
          duration: '2 months',
          soap: {
            subjective: 'Mia feels less fatigued when compliant with Ferrous Sulfate.',
            objective: 'Conjunctival pallor improved. Hemoglobin 11.8 g/dL (up from 9.9 g/dL). Ferritin 24 ng/mL.',
            assessment: 'Responding iron deficiency anemia on oral supplementation.',
            plan: 'Continue Ferrous Sulfate 325mg daily for additional 60 days to replenish iron stores.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-404',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          date: '2026-11-02',
          time: '03:00 PM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Postmenopausal bone health review.',
          symptoms: 'No fragility fractures, falls, or back pain.',
          history: 'Osteoporosis, T-score -2.8 at lumbar spine.',
          duration: 'Annual review',
          soap: {
            subjective: 'Ava adheres to Fosamax instructions (upright for 30 minutes with water).',
            objective: 'Height stable at 64 inches. Normal gait without assistive devices.',
            assessment: 'Severe osteoporosis on weekly bisphosphonate therapy.',
            plan: 'Schedule repeat DEXA scan in 6 months. Continue Calcium and Vitamin D3.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-405',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          date: '2026-10-25',
          time: '11:00 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Bilateral knee stiffness after sitting > 30 minutes.',
          symptoms: 'Joint crepitus, no swelling or redness.',
          history: 'Knee osteoarthritis.',
          duration: '6 months',
          soap: {
            subjective: 'Liam wishes to avoid NSAIDs due to past history of gastritis.',
            objective: 'Mild crepitus on passive flexion bilaterally. Ligamentous stability intact.',
            assessment: 'Bilateral knee osteoarthritis, mild to moderate.',
            plan: 'Prescribe topical Voltaren gel; referral to physical therapy for quadriceps strengthening.'
          },
          status: 'Completed'
        }
      ],
      prescriptions: [
        {
          id: 'RX-920',
          rxCode: 'RX-HC-2026-0920',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          date: '2026-11-20',
          medications: [
            { name: 'Empagliflozin (Jardiance)', strength: '10 mg', dosage: '1 tablet', freq: 'Once Daily in morning', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take with or without food. Maintain adequate daily hydration.' },
            { name: 'Losartan Potassium', strength: '50 mg', dosage: '1 tablet', freq: 'Once Daily', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take consistently at the same time each day.' }
          ],
          safetyReview: 'Passed - SGLT2 & ARB renal protocol approved',
          status: 'Active',
          physicianNotes: 'Kidney protective medication combination.'
        },
        {
          id: 'RX-921',
          rxCode: 'RX-HC-2026-0921',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          date: '2026-11-15',
          medications: [
            { name: 'Semaglutide (Wegovy)', strength: '1.0 mg/0.5mL', dosage: '1 pen injection', freq: 'Once Weekly subcutaneous', route: 'SubQ', duration: '28 Days', qty: '4 Single-dose Pens', instructions: 'Inject subcutaneously into abdomen or thigh on the same day weekly.' }
          ],
          safetyReview: 'Passed - Titration schedule verified',
          status: 'Active',
          physicianNotes: 'Step-up dose for chronic weight management.'
        },
        {
          id: 'RX-922',
          rxCode: 'RX-HC-2026-0922',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          date: '2026-11-08',
          medications: [
            { name: 'Ferrous Sulfate', strength: '325 mg', dosage: '1 tablet', freq: 'Once Daily', route: 'Oral', duration: '60 Days', qty: '60 Tablets', instructions: 'Take on empty stomach or with vitamin C/orange juice for maximum absorption.' }
          ],
          safetyReview: 'Passed - Safe hematology replacement',
          status: 'Active',
          physicianNotes: 'Iron stores replenishment.'
        },
        {
          id: 'RX-923',
          rxCode: 'RX-HC-2026-0923',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          date: '2026-11-02',
          medications: [
            { name: 'Alendronate Sodium (Fosamax)', strength: '70 mg', dosage: '1 tablet', freq: 'Once Weekly on Sunday', route: 'Oral', duration: '90 Days', qty: '12 Tablets', instructions: 'Take first thing in morning with 8oz plain water. Remain upright for 30 minutes.' }
          ],
          safetyReview: 'Passed - Esophageal precaution counseled',
          status: 'Active',
          physicianNotes: 'Bisphosphonate for severe osteoporosis.'
        },
        {
          id: 'RX-924',
          rxCode: 'RX-HC-2026-0924',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          date: '2026-10-25',
          medications: [
            { name: 'Diclofenac Sodium 1% Topical Gel (Voltaren)', strength: '1%', dosage: 'Apply 4 grams', freq: 'QID to affected knees', route: 'Topical', duration: '30 Days', qty: '2 x 100g Tubes', instructions: 'Apply topically to clean, dry knee skin.' }
          ],
          safetyReview: 'Passed - Topical route avoids gastric irritation',
          status: 'Active',
          physicianNotes: 'Localized osteoarthritis analgesia.'
        }
      ],
      labOrders: [
        {
          id: 'LAB-320',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          tests: ['Comprehensive Metabolic Panel', 'Urinary Albumin-to-Creatinine Ratio (UACR)', 'HbA1c'],
          orderDate: '2026-11-20',
          priority: 'Urgent',
          status: 'Results Ready',
          results: [
            { testName: 'Serum Creatinine', value: '1.14', unit: 'mg/dL', range: '0.60 - 1.10', flag: 'Abnormal' },
            { testName: 'eGFR', value: '58', unit: 'mL/min/1.73m²', range: '> 60', flag: 'Abnormal' },
            { testName: 'Serum Potassium', value: '4.8', unit: 'mEq/L', range: '3.5 - 5.0', flag: 'Normal' },
            { testName: 'UACR', value: '52', unit: 'mg/g', range: '< 30', flag: 'Abnormal' }
          ],
          reviewed: true,
          reportDate: '2026-11-20 09:15 AM'
        },
        {
          id: 'LAB-321',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          tests: ['Complete Blood Count (CBC)', 'Serum Ferritin', 'Total Iron Binding Capacity (TIBC)'],
          orderDate: '2026-11-18',
          priority: 'Routine',
          status: 'Results Ready',
          results: [
            { testName: 'Hemoglobin', value: '11.8', unit: 'g/dL', range: '12.0 - 15.5', flag: 'Normal' },
            { testName: 'Serum Ferritin', value: '24', unit: 'ng/mL', range: '15 - 150', flag: 'Normal' }
          ],
          reviewed: true,
          reportDate: '2026-11-18 01:45 PM'
        },
        {
          id: 'LAB-322',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          tests: ['Hepatic Function Panel', 'Lipid Panel', 'Fasting Blood Glucose'],
          orderDate: '2026-11-17',
          priority: 'Routine',
          status: 'In Progress',
          results: [],
          reviewed: false,
          reportDate: 'Pending Processing'
        },
        {
          id: 'LAB-323',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          tests: ['Serum 25-Hydroxyvitamin D', 'Total Calcium', 'TSH'],
          orderDate: '2026-11-14',
          priority: 'Routine',
          status: 'Results Ready',
          results: [
            { testName: '25-OH Vitamin D', value: '38', unit: 'ng/mL', range: '30 - 100', flag: 'Normal' },
            { testName: 'TSH', value: '2.1', unit: 'mIU/L', range: '0.4 - 4.0', flag: 'Normal' }
          ],
          reviewed: true,
          reportDate: '2026-11-14 04:30 PM'
        }
      ],
      imagingReports: [
        {
          id: 'IMG-420',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          modality: 'Dual-Energy X-ray Absorptiometry (DEXA Bone Density)',
          radiologist: 'Dr. Laura Palmer, MD',
          date: '2026-11-12',
          findings: 'Lumbar spine (L1-L4) BMD 0.724 g/cm², T-score -2.8. Left femoral neck BMD 0.612 g/cm², T-score -2.4. Total hip T-score -2.2.',
          impression: 'Osteoporosis at lumbar spine; osteopenia at femoral neck. High fracture risk warranting bisphosphonate continuation.',
          status: 'Reviewed',
          imageUrl: 'assets/images/dexa-scan-sample.jpg'
        },
        {
          id: 'IMG-421',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          modality: 'Weight-Bearing Bilateral Knee Radiographs (AP, Lateral, Sunrise)',
          radiologist: 'Dr. Laura Palmer, MD',
          date: '2026-11-05',
          findings: 'Moderate medial compartment joint space narrowing bilaterally with small subchondral osteophytes. No acute fracture or dislocation.',
          impression: 'Moderate bilateral medial compartment knee osteoarthritis.',
          status: 'Reviewed',
          imageUrl: 'assets/images/knee-xray-sample.jpg'
        },
        {
          id: 'IMG-422',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          modality: 'Renal Ultrasound with Doppler Velocity',
          radiologist: 'Dr. Laura Palmer, MD',
          date: '2026-10-22',
          findings: 'Both kidneys are normal in size (Right 10.8 cm, Left 11.1 cm) with mild cortical echogenicity increase consistent with diabetic nephropathy. No hydronephrosis.',
          impression: 'Sonographic findings consistent with medical renal disease secondary to diabetes mellitus.',
          status: 'Reviewed',
          imageUrl: 'assets/images/renal-us-sample.jpg'
        }
      ],
      carePlans: [
        {
          id: 'CP-520',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          title: 'Diabetic Kidney Disease Protection & Blood Pressure Stabilization',
          condition: 'Diabetic Nephropathy & HTN',
          careTeam: 'Dr. Sarah Bennett, Hope Valley Nurse Emily Ross, Diabetes Educator Chloe Price',
          progress: 70,
          startDate: '2026-02-01',
          nextFollowUp: '2026-12-10',
          goals: 'Sustain eGFR > 55, home BP < 130/80 mmHg, avoid NSAIDs, quarterly microalbumin check.',
          status: 'Active'
        },
        {
          id: 'CP-521',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          title: 'Metabolic & Sleep Health Optimization',
          condition: 'Obstructive Sleep Apnea & Obesity',
          careTeam: 'Dr. Sarah Bennett, Sleep Medicine Fellow Dr. Eric Walsh',
          progress: 65,
          startDate: '2026-02-15',
          nextFollowUp: '2026-11-30',
          goals: 'CPAP adherence > 6 hours/night, target 10% weight reduction via Wegovy + lifestyle.',
          status: 'Active'
        },
        {
          id: 'CP-522',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          title: 'Osteoporosis Fracture Risk Reduction',
          condition: 'Postmenopausal Osteoporosis',
          careTeam: 'Dr. Sarah Bennett, Physical Therapist Brian Clark',
          progress: 85,
          startDate: '2026-03-01',
          nextFollowUp: '2027-02-01',
          goals: 'Weekly Alendronate compliance, fall-prevention balance training, daily calcium 1200mg.',
          status: 'Active'
        },
        {
          id: 'CP-523',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          title: 'Osteoarthritis Joint Mobility & Non-Pharmacologic Pain Relief',
          condition: 'Bilateral Knee Osteoarthritis',
          careTeam: 'Dr. Sarah Bennett, Physical Therapist Brian Clark',
          progress: 78,
          startDate: '2026-04-15',
          nextFollowUp: '2026-12-05',
          goals: 'Low-impact cycling 3x weekly, topical diclofenac utilization, quadriceps strengthening.',
          status: 'Active'
        }
      ],
      tasks: [
        {
          id: 'TSK-620',
          title: 'Amara Okafor SGLT2 Medication Safety Phone Call',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          role: 'Nurse',
          assignee: 'Nurse Emily Ross, RN',
          dueDate: '2026-11-21',
          dueTime: '02:30 PM',
          priority: 'High',
          status: 'Pending',
          description: 'Assess hydration and educate on sick-day rules while taking Jardiance.'
        },
        {
          id: 'TSK-621',
          title: 'Noah Anderson Wegovy Dose Escalation Check',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          role: 'Clinical Pharmacist',
          assignee: 'Hope Valley Specialty Pharmacist',
          dueDate: '2026-11-22',
          dueTime: '10:00 AM',
          priority: 'Normal',
          status: 'In Progress',
          description: 'Check for GI tolerability before escalating to 1.7mg maintenance.'
        },
        {
          id: 'TSK-622',
          title: 'Mia Thompson Nutrition Consultation Scheduling',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          role: 'Dietitian',
          assignee: 'Registered Dietitian Chloe Price',
          dueDate: '2026-11-23',
          dueTime: '01:00 PM',
          priority: 'Normal',
          status: 'Pending',
          description: 'High dietary iron meal planning for young adult patient.'
        },
        {
          id: 'TSK-623',
          title: 'Fall Risk Assessment for Ava Robinson',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          role: 'Allied Health Professional',
          assignee: 'Brian Clark, PT',
          dueDate: '2026-11-25',
          dueTime: '11:30 AM',
          priority: 'Low',
          status: 'In Progress',
          description: 'Evaluate home environment safety and balance performance.'
        },
        {
          id: 'TSK-624',
          title: 'Archive Liam Walker Knee Radiography Report',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          role: 'Nurse',
          assignee: 'Nurse Emily Ross, RN',
          dueDate: '2026-11-16',
          dueTime: '04:00 PM',
          priority: 'Routine',
          status: 'Completed',
          description: 'Imaging records attached to electronic chart.'
        },
        {
          id: 'TSK-N301',
          taskId: 'TSK-N301',
          isNursingTask: true,
          isDemoSynthetic: true,
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          medoraId: 'MED-PAT-10550',
          mrn: 'MRN-10550',
          admissionId: 'ADM-HV-501',
          wardBedSummary: 'Renal & Endocrine Observation Ward · Room 104 · HV-104-A',
          surgeryId: null,
          facilityId: 'hope-valley',
          assignedByDoctorId: 'MED-DOC-001',
          assignedByDoctorName: 'Dr. Sarah Bennett',
          assignedToNurseId: 'NUR-301',
          assignedToNurseName: 'Emily Ross, RN',
          nurseDepartment: 'Clinical Nursing & Triage',
          nurseWard: 'Renal & Endocrine Observation Ward',
          role: 'Nurse',
          assignee: 'Emily Ross, RN (NUR-301)',
          taskType: 'Vital Signs Monitoring',
          taskTitle: 'Orthostatic BP & Strict Intake/Output Charting',
          title: 'Orthostatic BP & Strict Intake/Output Charting',
          surgeryDetails: null,
          instructions: 'Record supine and standing blood pressure twice per shift and maintain strict 24h urine output log.',
          description: 'Orthostatic BP and 24-hour renal intake/output monitoring.',
          priority: 'High',
          dueDate: '2026-12-05',
          dueTime: '05:00 PM',
          assignedAt: '2026-11-30 08:50 AM',
          dueAt: '2026-12-05 05:00 PM',
          status: 'Pending',
          nurseNotes: '',
          checklist: [],
          activityHistory: [
            { timestamp: '2026-11-30 08:50 AM', actor: 'Dr. Sarah Bennett (MED-DOC-001)', action: 'Assigned Nursing Task', note: 'Assigned to Emily Ross, RN.' }
          ]
        }
      ],
      nurses: [
        { id: 'NUR-301', name: 'Emily Ross, RN', facilityId: 'hope-valley', department: 'Clinical Nursing & Triage', ward: 'Renal & Endocrine Observation Ward', availability: 'On Duty' },
        { id: 'NUR-302', name: 'Grace Mensah, RN', facilityId: 'hope-valley', department: 'Outpatient Procedure & Sleep Suite', ward: 'Sleep & Metabolic Inpatient Suite', availability: 'Available' }
      ],
      referrals: [
        {
          id: 'REF-720',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          specialty: 'Nephrology',
          specialist: 'Dr. Jennifer Vance, MD',
          facility: 'Evanston Specialty Kidney Center',
          reason: 'Stage 2 diabetic nephropathy management and long-term renal preservation.',
          date: '2026-11-16',
          priority: 'High',
          status: 'Accepted',
          type: 'External'
        },
        {
          id: 'REF-721',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          specialty: 'Sleep Medicine',
          specialist: 'Dr. Eric Walsh, MD',
          facility: 'Hope Valley Sleep Disorders Laboratory',
          reason: 'CPAP mask re-fit and pressure re-titration.',
          date: '2026-11-11',
          priority: 'Normal',
          status: 'Accepted',
          type: 'Internal'
        },
        {
          id: 'REF-722',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          specialty: 'Orthopedics',
          specialist: 'Dr. Gregory Sloan, MD',
          facility: 'Hope Valley Sports & Orthopedic Institute',
          reason: 'Assessment for hyaluronic acid or corticosteroid knee joint injection.',
          date: '2026-11-04',
          priority: 'Normal',
          status: 'Pending',
          type: 'Internal'
        },
        {
          id: 'REF-723',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          specialty: 'Endocrinology',
          specialist: 'Dr. Katherine Meyer, MD',
          facility: 'North Shore Endocrine Associates',
          reason: 'Severe osteoporosis management review regarding anabolic bone-building agents.',
          date: '2026-10-28',
          priority: 'Normal',
          status: 'Completed',
          type: 'External'
        }
      ],
      telemedicine: [
        {
          id: 'TEL-820',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          time: '10:00 AM',
          date: '2026-11-20',
          reason: 'CPAP Telemetry Data & Weight Loss Review',
          waitingStatus: 'Patient Ready in Waiting Room',
          status: 'Waiting Room',
          duration: 'Scheduled 20 min',
          patientAvatar: 'assets/images/patient-noah-anderson.jpg'
        },
        {
          id: 'TEL-821',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          time: '03:30 PM',
          date: '2026-11-20',
          reason: 'DEXA Bone Density Scan Discussion',
          waitingStatus: 'Scheduled Telehealth',
          status: 'Scheduled',
          duration: 'Scheduled 20 min',
          patientAvatar: 'assets/images/patient-ava-robinson.jpg'
        },
        {
          id: 'TEL-822',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          time: '11:30 AM',
          date: '2026-11-10',
          reason: 'SGLT2 Initiation check-in',
          waitingStatus: 'Encounter Completed',
          status: 'Completed',
          duration: '16 min 50 sec',
          patientAvatar: 'assets/images/patient-amara-okafor.jpg'
        }
      ],
      remoteMonitoring: [
        {
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          condition: 'Diabetic Nephropathy Blood Pressure',
          device: 'Cellular Blood Pressure Monitor (Welch Allyn Home)',
          duration: '120-Day Renal BP Surveillance (Day 55/120)',
          frequency: 'Twice Daily (Morning & Evening)',
          latestReading: '136/82 mmHg, HR 72',
          lastSync: '22 mins ago',
          status: 'Active',
          alertStatus: 'Normal Range',
          history: [
            { date: '2026-11-20 08:00 AM', type: 'Blood Pressure', value: '136/82 mmHg', flag: 'Normal' },
            { date: '2026-11-19 08:15 AM', type: 'Blood Pressure', value: '134/80 mmHg', flag: 'Normal' }
          ]
        },
        {
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          condition: 'Severe OSA Nocturnal Compliance',
          device: 'Cellular CPAP Machine (ResMed AirSense 11)',
          duration: '90-Day Sleep Apnea Adherence (Day 38/90)',
          frequency: 'Nightly Automatic Cloud Sync',
          latestReading: '6.8 hrs/night, Residual AHI 2.4',
          lastSync: 'Today at 06:45 AM',
          status: 'Active',
          alertStatus: 'Good Compliance',
          history: [
            { date: '2026-11-20 06:45 AM', type: 'CPAP Usage', value: '6.8 hours', flag: 'Normal' },
            { date: '2026-11-19 07:00 AM', type: 'CPAP Usage', value: '7.1 hours', flag: 'Normal' }
          ]
        },
        {
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          condition: 'Chronic Weight Reduction Tracker',
          device: 'Connected Smart Body Scale (Withings Body+)',
          duration: '180-Day Metabolic Weight Pathway',
          frequency: 'Daily Morning Weigh-in',
          latestReading: '224.2 lbs (Lost 2.1 lbs this week)',
          lastSync: 'Today at 07:00 AM',
          status: 'Active',
          alertStatus: 'Positive Trend',
          history: [
            { date: '2026-11-20 07:00 AM', type: 'Weight', value: '224.2 lbs', flag: 'Normal' },
            { date: '2026-11-13 07:00 AM', type: 'Weight', value: '226.3 lbs', flag: 'Normal' }
          ]
        },
        {
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          condition: 'Type 2 Diabetes Home Glucose',
          device: 'Bluetooth Blood Glucose Meter (Contour Next One)',
          duration: '90-Day Glycemic Self-Monitoring',
          frequency: 'Daily Fasting Reading',
          latestReading: '128 mg/dL fasting',
          lastSync: 'Today at 07:30 AM',
          status: 'Active',
          alertStatus: 'Target Range',
          history: [
            { date: '2026-11-20 07:30 AM', type: 'Blood Glucose', value: '128 mg/dL', flag: 'Normal' },
            { date: '2026-11-19 07:30 AM', type: 'Blood Glucose', value: '132 mg/dL', flag: 'Normal' }
          ]
        }
      ],
      admissions: [
        {
          id: 'ADM-HV-501',
          facilityId: 'hope-valley',
          facilityName: 'Hope Valley Clinic',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          mrn: 'MRN-10550',
          admissionType: 'Planned',
          admissionDate: '2026-11-28',
          admissionDateTime: '2026-11-28 09:45 AM',
          reason: 'Diabetic nephropathy stabilization & renal dosing titration',
          ward: 'Renal & Endocrine Observation Ward',
          room: 'Room 104',
          bedNumber: 'HV-104-A',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '3 Days',
          admissionStatus: 'Under Treatment',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-HV-502',
          facilityId: 'hope-valley',
          facilityName: 'Hope Valley Clinic',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          mrn: 'MRN-10801',
          admissionType: 'Planned',
          admissionDate: '2026-11-29',
          admissionDateTime: '2026-11-29 01:15 PM',
          reason: 'Overnight sleep apnea cardiopulmonary CPAP titration study',
          ward: 'Sleep & Metabolic Inpatient Suite',
          room: 'Room 202',
          bedNumber: 'HV-202-B',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '2 Days',
          admissionStatus: 'Admitted',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        },
        {
          id: 'ADM-HV-503',
          facilityId: 'hope-valley',
          facilityName: 'Hope Valley Clinic',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          mrn: 'MRN-10802',
          admissionType: 'Emergency',
          admissionDate: '2026-11-30',
          admissionDateTime: '2026-11-30 07:30 AM',
          reason: 'Acute refractory asthma exacerbation requiring nebulized bronchodilators',
          ward: 'Acute Respiratory Care Ward',
          room: 'Room 109',
          bedNumber: 'HV-109-A',
          assignedDoctor: 'Dr. Sarah Bennett, MD (MED-DOC-001)',
          expectedStayDuration: '2 Days',
          admissionStatus: 'Under Treatment',
          transferStatus: 'None',
          dischargeStatus: 'Not Initiated',
          transferHistory: []
        }
      ],
      admissionRequests: [],
      transferRequests: [],
      dischargeSummaries: [],
      messages: [
        {
          id: 'MSG-21',
          recipientName: 'Amara Okafor',
          recipientRole: 'Patient (P-10550)',
          avatar: 'assets/images/patient-amara-okafor.jpg',
          type: 'patient',
          unread: false,
          lastMessage: 'Good morning Dr. Bennett, I have arrived at Hope Valley Clinic for my 08:30 visit.',
          timestamp: '08:20 AM',
          history: [
            { sender: 'recipient', text: 'Good morning Dr. Bennett, I have arrived at Hope Valley Clinic for my 08:30 visit.', time: '08:20 AM' }
          ]
        },
        {
          id: 'MSG-22',
          recipientName: 'Emily Ross, RN',
          recipientRole: 'Clinic Nurse Manager',
          avatar: 'assets/images/nurse-emily-ross.jpg',
          type: 'team',
          unread: true,
          lastMessage: 'Amara Okafor lab showed eGFR 58. I placed a renal alert on your desk.',
          timestamp: '08:45 AM',
          history: [
            { sender: 'recipient', text: 'Amara Okafor lab showed eGFR 58. I placed a renal alert on your desk.', time: '08:45 AM' }
          ]
        },
        {
          id: 'MSG-23',
          recipientName: 'Noah Anderson',
          recipientRole: 'Patient (P-10801)',
          avatar: 'assets/images/patient-noah-anderson.jpg',
          type: 'patient',
          unread: false,
          lastMessage: 'Hi Doctor, I uploaded my CPAP data log for our telehealth call today.',
          timestamp: '09:15 AM',
          history: [
            { sender: 'recipient', text: 'Hi Doctor, I uploaded my CPAP data log for our telehealth call today.', time: '09:15 AM' }
          ]
        },
        {
          id: 'MSG-24',
          recipientName: 'Chloe Price, RD',
          recipientRole: 'Registered Dietitian',
          avatar: 'assets/images/dietitian-chloe-price.jpg',
          type: 'team',
          unread: false,
          lastMessage: 'Mia Thompson iron-rich diet plan completed. She is booked for nutrition follow-up next month.',
          timestamp: 'Nov 16',
          history: [
            { sender: 'recipient', text: 'Mia Thompson iron-rich diet plan completed. She is booked for nutrition follow-up next month.', time: 'Nov 16 02:00 PM' }
          ]
        },
        {
          id: 'MSG-25',
          recipientName: 'Dr. Jennifer Vance, MD',
          recipientRole: 'Nephrology Specialist',
          avatar: 'assets/images/doctor-jennifer-vance.jpg',
          type: 'team',
          unread: false,
          lastMessage: 'Consultation note sent for Amara Okafor. Agree with continuing SGLT2 inhibitor.',
          timestamp: 'Nov 17',
          history: [
            { sender: 'recipient', text: 'Consultation note sent for Amara Okafor. Agree with continuing SGLT2 inhibitor.', time: 'Nov 17 05:10 PM' }
          ]
        }
      ],
      alerts: [
        {
          id: 'ALT-301',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          type: 'Renal Function Borderline Flag',
          description: 'Calculated eGFR dropped to 58 mL/min/1.73m² with microalbuminuria UACR 52 mg/g.',
          severity: 'Critical',
          time: 'Today, 08:45 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-302',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          type: 'Weight Trend Notice',
          description: 'Patient reached 224 lbs (-7 lbs since baseline). Clinical review for Wegovy titration.',
          severity: 'Warning',
          time: 'Today, 07:15 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-303',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          type: 'Severe Osteoporosis Notification',
          description: 'DEXA scan confirmed lumbar T-score of -2.8. Annual dental clearance required before continuing bisphosphonate.',
          severity: 'Warning',
          time: 'Nov 15, 03:00 PM',
          acknowledged: true,
          resolved: false,
          notes: 'Dental checkup reminder communicated to patient.'
        },
        {
          id: 'ALT-304',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          type: 'Hematology Surveillance Resolved',
          description: 'Hemoglobin normalized to 11.8 g/dL from prior 9.9 g/dL.',
          severity: 'Warning',
          time: 'Nov 12, 10:00 AM',
          acknowledged: true,
          resolved: true,
          notes: 'Iron replacement effective. Oral therapy continued.'
        }
      ],
      activities: [
        {
          id: 'AUD-840',
          time: 'Today 08:35 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Initiated Clinic Encounter',
          module: 'Consultations',
          record: 'CNS-401 (Amara Okafor)',
          status: 'Success',
          details: 'Began diabetic nephropathy re-evaluation at Hope Valley Clinic.'
        },
        {
          id: 'AUD-841',
          time: 'Today 08:10 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Physician Secure Sign-In',
          module: 'Authentication',
          record: 'Session MD-684920-IL',
          status: 'Success',
          details: 'Doctor signed in to Hope Valley Clinic ambulatory portal.'
        },
        {
          id: 'AUD-842',
          time: 'Nov 19 03:20 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Generated e-Prescription',
          module: 'Prescriptions',
          record: 'RX-920 (Amara Okafor)',
          status: 'Success',
          details: 'Prescribed Jardiance 10mg daily and Losartan 50mg daily.'
        },
        {
          id: 'AUD-843',
          time: 'Nov 18 01:45 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Reviewed Diagnostic Lab',
          module: 'Diagnostic Orders',
          record: 'LAB-321 (Mia Thompson)',
          status: 'Success',
          details: 'Reviewed normalized ferritin and hemoglobin results.'
        },
        {
          id: 'AUD-844',
          time: 'Nov 16 02:10 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Submitted Patient Referral',
          module: 'Tasks & Referrals',
          record: 'REF-720 (Amara Okafor)',
          status: 'Success',
          details: 'Referred patient to Evanston Specialty Kidney Center.'
        },
        {
          id: 'AUD-845',
          time: 'Nov 15 10:50 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Completed Telemedicine Visit',
          module: 'Telemedicine',
          record: 'TEL-822 (Noah Anderson)',
          status: 'Success',
          details: 'Virtual CPAP telemetry adherence consultation completed.'
        },
        {
          id: 'AUD-846',
          time: 'Nov 12 04:00 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Care Plan Milestone Achieved',
          module: 'Care Management',
          record: 'CP-522 (Ava Robinson)',
          status: 'Success',
          details: 'Recorded 85% progress on Osteoporosis Fracture Risk Reduction plan.'
        },
        {
          id: 'AUD-847',
          time: 'Nov 10 09:30 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Acknowledged Clinical Alert',
          module: 'Clinical Alerts',
          record: 'ALT-304 (Mia Thompson)',
          status: 'Success',
          details: 'Marked anemia resolution alert acknowledged and resolved.'
        }
      ]
    },

    // =========================================================================
    // FACILITY 4: INDEPENDENT PRACTICE (PRIVATE PRACTICE — RPM DISABLED BY DEFAULT)
    // =========================================================================
    'independent-practice': {
      patients: [
        {
          id: 'P-40101',
          name: 'Julian Mercer',
          mrn: 'MRN-40101',
          age: 49,
          gender: 'Male',
          dob: '1977-03-14',
          bloodGroup: 'A+',
          phone: '+1 (312) 555-4101',
          email: 'julian.mercer@private-mail.com',
          address: '1240 N Astor St, Apt 8A, Chicago, IL 60610',
          emergencyContact: 'Claire Mercer (Spouse) - +1 (312) 555-4102',
          conditions: ['Stage 1 Essential Hypertension', 'Mixed Hyperlipidemia'],
          allergies: ['NKDA'],
          tags: ['Private Care', 'Preventive Cardiology'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-02-04',
          ghanaCardId: 'GHA-410293847-1',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Julian_Mercer.png',
            fileType: 'image/png',
            uploadedDate: '2026-02-04',
            uploadedBy: 'Private Practice Front Desk'
          },
          vitals: { bp: '132/82 mmHg', hr: '70 bpm', temp: '98.4 °F', spo2: '98%', bmi: '26.1', bg: '96 mg/dL' },
          medications: [
            { name: 'Valsartan', dosage: '160 mg', freq: 'Once Daily', route: 'Oral' },
            { name: 'Atorvastatin', dosage: '20 mg', freq: 'Once Daily at bedtime', route: 'Oral' }
          ]
        },
        {
          id: 'P-40102',
          name: 'Nadia Boateng',
          mrn: 'MRN-40102',
          age: 35,
          gender: 'Female',
          dob: '1991-08-22',
          bloodGroup: 'O+',
          phone: '+1 (312) 555-4103',
          email: 'nadia.boateng@private-mail.com',
          address: '340 W Diversey Pkwy, Chicago, IL 60657',
          emergencyContact: 'Samuel Boateng (Spouse) - +1 (312) 555-4104',
          conditions: ['Subclinical Hypothyroidism', 'Iron Deficiency Anemia'],
          allergies: ['Trimethoprim-Sulfamethoxazole (Rash)'],
          tags: ['Private Care', 'Endocrine Follow-up'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-03-11',
          ghanaCardId: 'GHA-410582914-7',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Nadia_Boateng.pdf',
            fileType: 'application/pdf',
            uploadedDate: '2026-03-11',
            uploadedBy: 'Private Practice Front Desk'
          },
          vitals: { bp: '116/74 mmHg', hr: '74 bpm', temp: '98.5 °F', spo2: '99%', bmi: '22.4', bg: '88 mg/dL' },
          medications: [
            { name: 'Levothyroxine Sodium', dosage: '50 mcg', freq: 'Once Daily fasting', route: 'Oral' },
            { name: 'Ferrous Bisglycinate', dosage: '25 mg', freq: 'Once Daily', route: 'Oral' }
          ]
        },
        {
          id: 'P-40103',
          name: 'Kwabena Osei',
          mrn: 'MRN-40103',
          age: 56,
          gender: 'Male',
          dob: '1970-11-09',
          bloodGroup: 'B+',
          phone: '+1 (312) 555-4105',
          email: 'kwabena.osei@private-mail.com',
          address: '2150 N Lincoln Park W, Chicago, IL 60614',
          emergencyContact: 'Efua Osei (Spouse) - +1 (312) 555-4106',
          conditions: ['Type 2 Diabetes Mellitus', 'Hypertension'],
          allergies: ['Penicillin (Urticaria)'],
          tags: ['High Risk', 'Private Care', 'Metabolic Program'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-01-22',
          ghanaCardId: 'GHA-410928371-4',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Kwabena_Osei.jpg',
            fileType: 'image/jpeg',
            uploadedDate: '2026-01-22',
            uploadedBy: 'Private Practice Front Desk'
          },
          vitals: { bp: '140/88 mmHg', hr: '78 bpm', temp: '98.3 °F', spo2: '97%', bmi: '29.2', bg: '138 mg/dL' },
          medications: [
            { name: 'Metformin HCl', dosage: '850 mg', freq: 'BID with meals', route: 'Oral' },
            { name: 'Losartan Potassium', dosage: '100 mg', freq: 'Once Daily', route: 'Oral' }
          ]
        },
        {
          id: 'P-40104',
          name: 'Hannah Lindqvist',
          mrn: 'MRN-40104',
          age: 31,
          gender: 'Female',
          dob: '1995-05-19',
          bloodGroup: 'O-',
          phone: '+1 (312) 555-4107',
          email: 'hannah.lindqvist@private-mail.com',
          address: '845 W Barry Ave, Chicago, IL 60657',
          emergencyContact: 'Erik Lindqvist (Brother) - +1 (312) 555-4108',
          conditions: ['Episodic Tension Headache', 'Generalized Anxiety (Mild)'],
          allergies: ['NKDA'],
          tags: ['Private Care', 'Executive Wellness'],
          consentStatus: 'Full Clinical Consent',
          consentDate: '2026-04-02',
          ghanaCardId: 'GHA-410739201-8',
          ghanaCardDocument: {
            fileName: 'Ghana_Card_Hannah_Lindqvist.png',
            fileType: 'image/png',
            uploadedDate: '2026-04-02',
            uploadedBy: 'Private Practice Front Desk'
          },
          vitals: { bp: '112/72 mmHg', hr: '66 bpm', temp: '98.2 °F', spo2: '99%', bmi: '21.6', bg: '86 mg/dL' },
          medications: [
            { name: 'Magnesium Glycinate', dosage: '400 mg', freq: 'Nightly', route: 'Oral' }
          ]
        }
      ],
      appointments: [
        {
          id: 'APT-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          time: '09:00 AM',
          date: '2026-11-30',
          type: 'In-Person Consultation',
          reason: 'Quarterly Hypertension & Lipid Optimization',
          checkInStatus: 'Checked-In',
          consultationStatus: 'In Progress',
          room: 'Private Suite A'
        },
        {
          id: 'APT-4002',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          mrn: 'MRN-40102',
          time: '10:30 AM',
          date: '2026-11-30',
          type: 'Video Teleconsultation',
          reason: 'TSH & Ferritin Lab Results Discussion',
          checkInStatus: 'Waiting Room',
          consultationStatus: 'Scheduled',
          room: 'Private Telehealth Room'
        },
        {
          id: 'APT-4003',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          time: '01:30 PM',
          date: '2026-11-30',
          type: 'In-Person Consultation',
          reason: 'Glycemic Control & Blood Pressure Medication Review',
          checkInStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          room: 'Private Suite A'
        },
        {
          id: 'APT-4004',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          mrn: 'MRN-40104',
          time: '03:00 PM',
          date: '2026-11-30',
          type: 'Video Teleconsultation',
          reason: 'Stress Management & Preventive Wellness Check',
          checkInStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          room: 'Private Telehealth Room'
        }
      ],
      consultations: [
        {
          id: 'CNS-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          date: '2026-11-30',
          time: '09:00 AM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Quarterly blood pressure and lipid follow-up.',
          symptoms: 'No chest pain, dizziness, or exercise intolerance.',
          history: 'Essential hypertension well managed on Valsartan 160mg daily.',
          duration: 'Ongoing maintenance',
          soap: {
            subjective: 'Patient adheres strictly to daily Valsartan and Atorvastatin regimen with regular aerobic cycling.',
            objective: 'BP 132/82 mmHg, HR 70 bpm. Heart sounds S1/S2 regular, lungs clear bilaterally.',
            assessment: 'Controlled Stage 1 Hypertension and Mixed Hyperlipidemia.',
            plan: 'Continue current therapy. Repeat fasting lipid panel in 4 months.'
          },
          status: 'In Progress'
        },
        {
          id: 'CNS-4002',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          mrn: 'MRN-40102',
          date: '2026-11-28',
          time: '11:00 AM',
          type: 'Video Teleconsultation',
          chiefComplaint: 'Fatigue resolution and follow-up thyroid panel review.',
          symptoms: 'Improved daytime energy following 8 weeks of Levothyroxine and iron therapy.',
          history: 'Subclinical hypothyroidism and iron deficiency anemia.',
          duration: '8 weeks',
          soap: {
            subjective: 'Reports improved energy and normal menstrual cycle regularity.',
            objective: 'Alert, well-appearing via video. TSH normalized to 2.2 mIU/L; Ferritin improved to 36 ng/mL.',
            assessment: 'Euthyroid on Levothyroxine 50mcg; resolving iron deficiency.',
            plan: 'Maintain Levothyroxine 50mcg daily and continue Ferrous Bisglycinate for 60 days.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-4003',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          date: '2026-11-24',
          time: '02:00 PM',
          type: 'In-Person Consultation',
          chiefComplaint: 'Elevated morning home blood pressure readings and HbA1c review.',
          symptoms: 'Occasional mild occipital headache in mornings.',
          history: 'Type 2 Diabetes and Hypertension.',
          duration: '2 weeks',
          soap: {
            subjective: 'Reports consistent Metformin adherence; occasional missed evening walk.',
            objective: 'BP 140/88 mmHg, HR 78 bpm. HbA1c 7.3%, fasting glucose 138 mg/dL.',
            assessment: 'Suboptimally controlled Hypertension; fair glycemic control.',
            plan: 'Order CMP and repeat lipid profile; reinforce DASH diet and sodium restriction.'
          },
          status: 'Completed'
        },
        {
          id: 'CNS-4004',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          mrn: 'MRN-40104',
          date: '2026-11-30',
          time: '03:00 PM',
          type: 'Video Teleconsultation',
          chiefComplaint: 'Scheduled preventive wellness and headache frequency check.',
          symptoms: 'Reduced tension headache frequency with magnesium supplementation.',
          history: 'Episodic tension headache.',
          duration: '1 month',
          soap: {
            subjective: 'Scheduled virtual check-in.',
            objective: 'Awaiting virtual encounter.',
            assessment: 'Awaiting physician evaluation.',
            plan: 'Assess headache diary and sleep hygiene progress.'
          },
          status: 'Scheduled'
        }
      ],
      telemedicine: [
        {
          id: 'TEL-4001',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          time: '10:30 AM',
          date: '2026-11-30',
          reason: 'TSH & Ferritin Lab Results Discussion',
          waitingStatus: 'Patient Ready in Waiting Room',
          status: 'Waiting Room',
          duration: 'Scheduled 20 min'
        },
        {
          id: 'TEL-4002',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          time: '03:00 PM',
          date: '2026-11-30',
          reason: 'Stress Management & Preventive Wellness Check',
          waitingStatus: 'Scheduled Telehealth',
          status: 'Scheduled',
          duration: 'Scheduled 20 min'
        },
        {
          id: 'TEL-4003',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          time: '04:00 PM',
          date: '2026-11-18',
          reason: 'Home Blood Pressure Log Review',
          waitingStatus: 'Encounter Completed',
          status: 'Completed',
          duration: '15 min 20 sec'
        }
      ],
      prescriptions: [
        {
          id: 'RX-4001',
          rxCode: 'RX-PRV-2026-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          date: '2026-11-20',
          medications: [
            { name: 'Valsartan', strength: '160 mg', dosage: '1 tablet', freq: 'Once Daily', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take at the same time each morning.' },
            { name: 'Atorvastatin Calcium', strength: '20 mg', dosage: '1 tablet', freq: 'Once Daily at bedtime', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Avoid excessive grapefruit intake.' }
          ],
          safetyReview: 'Passed - No Drug Interactions',
          status: 'Active',
          physicianNotes: 'Private outpatient maintenance refill.'
        },
        {
          id: 'RX-4002',
          rxCode: 'RX-PRV-2026-4002',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          date: '2026-11-18',
          medications: [
            { name: 'Levothyroxine Sodium', strength: '50 mcg', dosage: '1 tablet', freq: 'Once Daily fasting', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Take 30-60 minutes before breakfast; separate from iron by 4 hours.' }
          ],
          safetyReview: 'Passed - Timing Separation Noted',
          status: 'Active',
          physicianNotes: 'Counselled on separating iron supplement by 4 hours.'
        },
        {
          id: 'RX-4003',
          rxCode: 'RX-PRV-2026-4003',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          date: '2026-11-24',
          medications: [
            { name: 'Metformin HCl', strength: '850 mg', dosage: '1 tablet', freq: 'BID with meals', route: 'Oral', duration: '90 Days', qty: '180 Tablets', instructions: 'Take with breakfast and dinner.' },
            { name: 'Losartan Potassium', strength: '100 mg', dosage: '1 tablet', freq: 'Once Daily', route: 'Oral', duration: '90 Days', qty: '90 Tablets', instructions: 'Monitor home blood pressure weekly.' }
          ],
          safetyReview: 'Passed - No Drug Interactions',
          status: 'Active',
          physicianNotes: 'Updated maintenance script.'
        }
      ],
      prescriptionRequests: [
        {
          id: 'RX-REQ-401',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          requestedMedication: 'Valsartan 160 mg Oral Tablet',
          prescriptionType: 'Refill Renewal',
          requestDate: '2026-11-29',
          reason: '90-day private pharmacy refill request.',
          status: 'Pending Review',
          declineReason: ''
        },
        {
          id: 'RX-REQ-402',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          mrn: 'MRN-40102',
          requestedMedication: 'Ferrous Bisglycinate 25 mg Capsule',
          prescriptionType: 'Refill Renewal',
          requestDate: '2026-11-28',
          reason: 'Continuation of iron repletion protocol.',
          status: 'Pending Review',
          declineReason: ''
        },
        {
          id: 'RX-REQ-403',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          requestedMedication: 'Metformin HCl 850 mg Oral Tablet',
          prescriptionType: 'Refill Renewal',
          requestDate: '2026-11-25',
          reason: 'Routine diabetes refill.',
          status: 'Approved',
          declineReason: ''
        }
      ],
      labOrders: [
        {
          id: 'LAB-4001',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          tests: ['Ultra-sensitive TSH', 'Serum Ferritin', 'Complete Blood Count'],
          orderDate: '2026-11-22',
          priority: 'Routine',
          status: 'Results Ready',
          results: [
            { testName: 'TSH', value: '2.2', unit: 'mIU/L', range: '0.4 - 4.0', flag: 'Normal' },
            { testName: 'Serum Ferritin', value: '36', unit: 'ng/mL', range: '15 - 150', flag: 'Normal' },
            { testName: 'Hemoglobin', value: '12.4', unit: 'g/dL', range: '12.0 - 15.5', flag: 'Normal' }
          ],
          reviewed: true,
          reportDate: '2026-11-26 10:15 AM'
        },
        {
          id: 'LAB-4002',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          tests: ['Hemoglobin A1c', 'Comprehensive Metabolic Panel', 'Lipid Panel'],
          orderDate: '2026-11-24',
          priority: 'Urgent',
          status: 'Results Ready',
          results: [
            { testName: 'Hemoglobin A1c', value: '7.3', unit: '%', range: '< 7.0 Target', flag: 'Abnormal' },
            { testName: 'Serum Creatinine', value: '1.12', unit: 'mg/dL', range: '0.74 - 1.35', flag: 'Normal' },
            { testName: 'LDL Cholesterol', value: '118', unit: 'mg/dL', range: '< 100', flag: 'Abnormal' }
          ],
          reviewed: false,
          reportDate: '2026-11-28 03:20 PM'
        },
        {
          id: 'LAB-4003',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          tests: ['Fasting Lipid Panel', 'Basic Metabolic Panel'],
          orderDate: '2026-11-29',
          priority: 'Routine',
          status: 'In Progress',
          results: [],
          reviewed: false,
          reportDate: 'Pending Processing'
        }
      ],
      imagingReports: [
        {
          id: 'IMG-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          modality: '12-Lead Resting ECG & Baseline Echocardiogram',
          radiologist: 'Dr. Sarah Bennett, MD (External Reference Read)',
          date: '2026-11-12',
          findings: 'Normal sinus rhythm at 68 bpm. LVEF 62%, no regional wall motion abnormalities, trace mitral regurgitation.',
          impression: 'Normal resting echocardiogram with preserved systolic function.',
          status: 'Reviewed',
          imageUrl: 'assets/images/ecg-sample.jpg'
        },
        {
          id: 'IMG-4002',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          modality: 'Carotid Duplex Ultrasound (Screening)',
          radiologist: 'Midwest Private Imaging Associates',
          date: '2026-11-10',
          findings: 'Mild intimal thickening in bilateral internal carotid arteries; < 25% luminal narrowing.',
          impression: 'Mild non-obstructive carotid atherosclerosis; continue lipid-lowering and BP therapy.',
          status: 'Reviewed',
          imageUrl: 'assets/images/carotid-us-sample.jpg'
        },
        {
          id: 'IMG-4003',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          modality: 'Brain MRI without Contrast (Headache Workup)',
          radiologist: 'Midwest Private Imaging Associates',
          date: '2026-10-28',
          findings: 'Normal brain parenchyma, no mass lesion, hemorrhage, or acute ischemia.',
          impression: 'Unremarkable non-contrast MRI brain.',
          status: 'Reviewed',
          imageUrl: 'assets/images/mri-brain-sample.jpg'
        }
      ],
      carePlans: [
        {
          id: 'CP-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          age: 49,
          gender: 'Male',
          title: 'Private Preventive Cardiovascular Risk Reduction',
          condition: 'Essential Hypertension & Mixed Hyperlipidemia',
          description: 'Individualized private practice cardiovascular risk optimization plan targeting BP < 125/80 mmHg and LDL-C < 85 mg/dL.',
          careTeam: 'Dr. Sarah Bennett, MD (Private Practice Lead)',
          progress: 82,
          startDate: '2026-02-04',
          expectedEndDate: '2027-02-04',
          nextFollowUp: '2026-12-20',
          goals: 'Sustain home BP < 125/80 mmHg and 150 min/week aerobic exercise.',
          treatmentPlan: 'Continue Valsartan 160mg daily and Atorvastatin 20mg nightly.',
          status: 'Active'
        },
        {
          id: 'CP-4002',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          age: 56,
          gender: 'Male',
          title: 'Metabolic Control & Glycemic Reduction Pathway',
          condition: 'Type 2 Diabetes Mellitus & Hypertension',
          description: 'Structured private clinic protocol for HbA1c < 7.0% and ambulatory blood pressure optimization.',
          careTeam: 'Dr. Sarah Bennett, MD, Private Nutrition Consultant',
          progress: 64,
          startDate: '2026-01-22',
          expectedEndDate: '2027-01-22',
          nextFollowUp: '2026-12-10',
          goals: 'Reduce HbA1c from 7.3% to < 6.8% within 12 weeks.',
          treatmentPlan: 'Metformin 850mg BID, Losartan 100mg daily, low-glycemic meal plan.',
          status: 'Active'
        },
        {
          id: 'CP-4003',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          mrn: 'MRN-40102',
          age: 35,
          gender: 'Female',
          title: 'Endocrine & Hematologic Restoration Plan',
          condition: 'Subclinical Hypothyroidism & Iron Deficiency',
          description: 'Targeted thyroid and ferritin restoration care plan.',
          careTeam: 'Dr. Sarah Bennett, MD',
          progress: 88,
          startDate: '2026-03-11',
          expectedEndDate: '2027-03-11',
          nextFollowUp: '2027-01-15',
          goals: 'Maintain TSH 1.5 - 2.5 mIU/L and ferritin > 40 ng/mL.',
          treatmentPlan: 'Levothyroxine 50mcg fasting daily and oral iron repletion.',
          status: 'Active'
        }
      ],
      carePrograms: [
        {
          id: 'CP-PRV-01',
          name: 'Private Preventive Cardiometabolic Wellness Program',
          condition: 'Hypertension & Dyslipidemia',
          duration: '12 Months',
          owner: 'Dr. Sarah Bennett, MD',
          clinicalLead: 'Dr. Sarah Bennett, MD',
          description: 'Concierge-level preventive heart and metabolic risk optimization for private outpatient clinic patients.',
          enrolledCount: 2,
          onTrackCount: 1,
          needsReviewCount: 1,
          nextReviewDate: '2026-12-18',
          status: 'Active',
          enrolledPatientsData: [
            { patientId: 'P-40101', patientName: 'Julian Mercer', mrn: 'MRN-40101', condition: 'Hypertension & Hyperlipidemia', progress: 82, status: 'On Track', nextReviewDate: '2026-12-20' },
            { patientId: 'P-40103', patientName: 'Kwabena Osei', mrn: 'MRN-40103', condition: 'T2D & Hypertension', progress: 64, status: 'Needs Review', nextReviewDate: '2026-12-10' }
          ],
          timeline: [
            { phase: 'Phase 1: Comprehensive Baseline Risk Profiling', timeframe: 'Month 1', status: 'Completed', details: 'Full lipid subfractions, ECG, and lifestyle evaluation.' },
            { phase: 'Phase 2: Pharmacologic & Dietary Titration', timeframe: 'Months 2–6', status: 'In Progress', details: 'Quarterly clinic checks and home BP diary review.' },
            { phase: 'Phase 3: Long-Term Maintenance', timeframe: 'Months 7–12', status: 'Upcoming', details: 'Semi-annual biomarker verification.' }
          ],
          outcomes: {
            totalEnrolled: 2,
            meetingGoals: 1,
            requiringReview: 1,
            goalAchievementRate: 50,
            clinicalNotes: 'Private cohort maintains 100% follow-up adherence.'
          }
        },
        {
          id: 'CP-PRV-02',
          name: 'Women’s Thyroid & Nutritional Vitality Pathway',
          condition: 'Endocrine & Micronutrient Health',
          duration: '6 Months',
          owner: 'Dr. Sarah Bennett, MD',
          clinicalLead: 'Dr. Sarah Bennett, MD',
          description: 'Targeted outpatient thyroid hormone and iron-balance optimization.',
          enrolledCount: 2,
          onTrackCount: 2,
          needsReviewCount: 0,
          nextReviewDate: '2027-01-12',
          status: 'Active',
          enrolledPatientsData: [
            { patientId: 'P-40102', patientName: 'Nadia Boateng', mrn: 'MRN-40102', condition: 'Subclinical Hypothyroidism', progress: 88, status: 'On Track', nextReviewDate: '2027-01-15' },
            { patientId: 'P-40104', patientName: 'Hannah Lindqvist', mrn: 'MRN-40104', condition: 'Executive Preventive Care', progress: 90, status: 'On Track', nextReviewDate: '2027-01-20' }
          ],
          timeline: [
            { phase: 'Phase 1: Baseline Endocrine & Iron Panel', timeframe: 'Month 1', status: 'Completed', details: 'TSH, Free T4, Ferritin, and CBC review.' },
            { phase: 'Phase 2: Therapeutic Stabilization', timeframe: 'Months 2–6', status: 'In Progress', details: '8-week repeat labs and symptom tracking.' }
          ],
          outcomes: {
            totalEnrolled: 2,
            meetingGoals: 2,
            requiringReview: 0,
            goalAchievementRate: 100,
            clinicalNotes: 'Both patients achieved target symptom improvement.'
          }
        }
      ],
      tasks: [
        {
          id: 'TSK-4001',
          title: 'Review Kwabena Osei Repeat HbA1c & Lipid Results',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          role: 'Primary Physician',
          assignee: 'Dr. Sarah Bennett, MD',
          dueDate: '2026-11-30',
          dueTime: '04:00 PM',
          priority: 'High',
          status: 'Pending',
          description: 'Assess whether to add low-dose rosuvastatin given LDL 118 mg/dL.'
        },
        {
          id: 'TSK-4002',
          title: 'Confirm Nadia Boateng Virtual Appointment Link',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          role: 'Clinic Coordinator',
          assignee: 'Private Practice Coordinator',
          dueDate: '2026-11-30',
          dueTime: '10:00 AM',
          priority: 'Normal',
          status: 'Completed',
          description: 'Patient checked into virtual waiting room.'
        },
        {
          id: 'TSK-4003',
          title: 'Prepare Executive Wellness Summary for Hannah Lindqvist',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          role: 'Primary Physician',
          assignee: 'Dr. Sarah Bennett, MD',
          dueDate: '2026-12-02',
          dueTime: '12:00 PM',
          priority: 'Low',
          status: 'In Progress',
          description: 'Compile annual preventive lab and MRI wellness summary.'
        }
      ],
      referrals: [
        {
          id: 'REF-4001',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          specialty: 'Ophthalmology',
          specialist: 'Dr. Miriam Kofi, MD',
          facility: 'Michigan Ave Retina & Eye Associates',
          reason: 'Annual dilated diabetic retinal screening.',
          date: '2026-11-24',
          priority: 'Normal',
          status: 'Accepted',
          type: 'External'
        },
        {
          id: 'REF-4002',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          specialty: 'Preventive Nutrition',
          specialist: 'Elena Brooks, MS, RDN',
          facility: 'Lakeshore Nutrition Consultancy',
          reason: 'Mediterranean & DASH dietary planning.',
          date: '2026-11-15',
          priority: 'Low',
          status: 'Completed',
          type: 'External'
        },
        {
          id: 'REF-4003',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          specialty: 'Physical Therapy',
          specialist: 'Marcus Cole, DPT',
          facility: 'River North Spine & Posture Clinic',
          reason: 'Cervical posture rehabilitation for tension headaches.',
          date: '2026-11-12',
          priority: 'Normal',
          status: 'Accepted',
          type: 'External'
        }
      ],
      followUps: [
        {
          id: 'FLP-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          followUpDate: '2026-12-20',
          followUpTime: '09:30 AM',
          reason: 'Review Fasting Lipid Panel & Blood Pressure Log',
          type: 'In-Person Consultation',
          condition: 'Stable',
          previousVitals: 'BP 134/84 mmHg',
          currentVitals: 'BP 132/82 mmHg',
          followUpNotes: 'Patient tolerating Valsartan & Atorvastatin cleanly.',
          treatmentResponse: 'Good BP control.',
          carePlanReview: 'Preventive CV Plan on track.',
          medicationReview: 'Continue maintenance.',
          nextFollowUpDate: '2027-03-20',
          status: 'Scheduled'
        },
        {
          id: 'FLP-4002',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          followUpDate: '2026-12-10',
          followUpTime: '02:00 PM',
          reason: 'HbA1c & Blood Pressure Titration Check',
          type: 'In-Person Consultation',
          condition: 'Needs Review',
          previousVitals: 'BP 142/90 mmHg, BG 144 mg/dL',
          currentVitals: 'BP 140/88 mmHg, BG 138 mg/dL',
          followUpNotes: 'Evaluate home BP readings after DASH reinforcement.',
          treatmentResponse: 'Gradual improvement.',
          carePlanReview: 'Metabolic pathway active.',
          medicationReview: 'Continue Metformin & Losartan.',
          nextFollowUpDate: '2027-02-10',
          status: 'Scheduled'
        },
        {
          id: 'FLP-4003',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          mrn: 'MRN-40102',
          followUpDate: '2027-01-15',
          followUpTime: '11:00 AM',
          reason: 'Endocrine & Ferritin Re-evaluation',
          type: 'Video Teleconsultation',
          condition: 'Stable',
          previousVitals: 'BP 116/74 mmHg',
          currentVitals: 'BP 116/74 mmHg',
          followUpNotes: 'Repeat TSH and ferritin after 90 days.',
          treatmentResponse: 'Fatigue resolved.',
          carePlanReview: 'On track.',
          medicationReview: 'Maintain Levothyroxine 50mcg.',
          nextFollowUpDate: '2027-04-15',
          status: 'Scheduled'
        }
      ],
      consentRecords: [
        { id: 'CNS-PRV-01', patientName: 'Julian Mercer', patientId: 'P-40101', mrn: 'MRN-40101', consentType: 'Private Practice Treatment & Records Consent', consentMethod: 'Digital Consent', consentChannel: 'Medora Patient Portal', requestedCategory: 'Demographics, Clinical Notes, Prescriptions, Labs', requestedBy: 'Dr. Sarah Bennett', requestDate: '2026-02-04', grantedDate: '2026-02-04', digitalAcceptedAt: '2026-02-04 09:12 AM', consentStatus: 'Approved' },
        { id: 'CNS-PRV-02', patientName: 'Nadia Boateng', patientId: 'P-40102', mrn: 'MRN-40102', consentType: 'Private Telehealth & Lab Release', consentMethod: 'Digital Consent', consentChannel: 'Medora Patient Portal', requestedCategory: 'Demographics, Clinical Notes, Labs, Medications', requestedBy: 'Dr. Sarah Bennett', requestDate: '2026-03-11', grantedDate: '2026-03-11', digitalAcceptedAt: '2026-03-11 02:40 PM', consentStatus: 'Approved' },
        { id: 'CNS-PRV-03', patientName: 'Kwabena Osei', patientId: 'P-40103', mrn: 'MRN-40103', consentType: 'Chronic Care & Referral Exchange', consentMethod: 'Digital Consent', consentChannel: 'Medora Patient Portal', requestedCategory: 'Demographics, Clinical Notes, Imaging, Referrals', requestedBy: 'Dr. Sarah Bennett', requestDate: '2026-01-22', grantedDate: '2026-01-22', digitalAcceptedAt: '2026-01-22 11:05 AM', consentStatus: 'Approved' },
        { id: 'CNS-PRV-04', patientName: 'Hannah Lindqvist', patientId: 'P-40104', mrn: 'MRN-40104', consentType: 'Executive Wellness Electronic Consent', consentMethod: 'Digital Consent', consentChannel: 'Medora Patient Portal', requestedCategory: 'Demographics, Clinical Notes, Imaging', requestedBy: 'Dr. Sarah Bennett', requestDate: '2026-04-02', grantedDate: '2026-04-02', digitalAcceptedAt: '2026-04-02 08:30 AM', consentStatus: 'Approved' }
      ],
      consentRequests: [
        {
          id: 'CSR-PRV-01',
          requestDate: '2026-11-29 09:00 AM',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          consultationType: 'In-Person Consultation',
          consentType: 'External Referral Sharing',
          requestedDataAccess: 'Ophthalmology Screening Report Sharing',
          categories: ['Clinical Notes', 'Laboratory Reports'],
          consentStatus: 'Approved',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: '1 Year',
          reason: 'Diabetic retinopathy specialist coordination.',
          history: [{ time: '2026-11-29 09:00 AM', event: 'Signed Electronic Consent', note: 'Approved by patient for private clinic referral coordination.' }]
        }
      ],
      remoteMonitoring: [
        {
          id: 'RPM-4001',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          device: 'Withings BPM Connect (Home BP Cuff)',
          metric: 'Home Blood Pressure',
          latestValue: '134/84 mmHg',
          baseline: '< 130/80 mmHg',
          lastSynced: '2026-11-29 08:15 AM',
          status: 'Normal',
          alertFlag: false,
          notes: 'Optional private clinic home hypertension log preserved across RPM toggle.'
        }
      ],
      invoices: [
        {
          id: 'INV-IND-2026101',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          mrn: 'MRN-40101',
          appointmentId: 'APT-4001',
          consultationId: 'CNS-4001',
          consultationType: 'In-Person Consultation',
          consultationDate: '2026-11-30',
          issueDate: '2026-11-30',
          currency: 'USD ($)',
          amount: 140.00,
          paidAmount: 140.00,
          balanceAmount: 0.00,
          status: 'Paid',
          paymentDate: '2026-11-30',
          collectedBy: 'Dr. Sarah Bennett',
          receiptNumber: 'RCP-IND-4001',
          notes: 'Paid in full at check-in (Card).'
        },
        {
          id: 'INV-IND-2026102',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          mrn: 'MRN-40102',
          appointmentId: null,
          consultationId: 'CNS-4002',
          consultationType: 'Video Teleconsultation',
          consultationDate: '2026-11-28',
          issueDate: '2026-11-28',
          currency: 'USD ($)',
          amount: 100.00,
          paidAmount: 100.00,
          balanceAmount: 0.00,
          status: 'Paid',
          paymentDate: '2026-11-28',
          collectedBy: 'Dr. Sarah Bennett',
          receiptNumber: 'RCP-IND-4002',
          notes: 'Paid via direct online card authorization.'
        },
        {
          id: 'INV-IND-2026103',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          mrn: 'MRN-40103',
          appointmentId: null,
          consultationId: 'CNS-4003',
          consultationType: 'In-Person Consultation',
          consultationDate: '2026-11-24',
          issueDate: '2026-11-24',
          currency: 'USD ($)',
          amount: 140.00,
          paidAmount: 70.00,
          balanceAmount: 70.00,
          status: 'Partially Paid',
          paymentDate: '2026-11-24',
          collectedBy: 'Dr. Sarah Bennett',
          receiptNumber: 'RCP-IND-4003',
          notes: 'Partial deposit received; remaining $70.00 due at next visit.'
        },
        {
          id: 'INV-IND-2026104',
          patientId: 'P-40104',
          patientName: 'Hannah Lindqvist',
          mrn: 'MRN-40104',
          appointmentId: 'APT-4004',
          consultationId: 'CNS-4004',
          consultationType: 'Video Teleconsultation',
          consultationDate: '2026-11-30',
          issueDate: '2026-11-30',
          currency: 'USD ($)',
          amount: 100.00,
          paidAmount: 0.00,
          balanceAmount: 100.00,
          status: 'Pending',
          paymentDate: null,
          collectedBy: null,
          receiptNumber: null,
          notes: 'Awaiting consultation payment settlement.'
        }
      ],
      payments: [
        {
          id: 'PAY-4001',
          receiptNumber: 'RCP-IND-4001',
          invoiceId: 'INV-IND-2026101',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          consultationType: 'In-Person Consultation',
          amount: 140.00,
          method: 'Card',
          paymentDate: '2026-11-30',
          recordedBy: 'Dr. Sarah Bennett',
          notes: 'Quarterly Hypertension & Lipid Optimization visit.'
        },
        {
          id: 'PAY-4002',
          receiptNumber: 'RCP-IND-4002',
          invoiceId: 'INV-IND-2026102',
          patientId: 'P-40102',
          patientName: 'Nadia Boateng',
          consultationType: 'Video Teleconsultation',
          amount: 100.00,
          method: 'Card',
          paymentDate: '2026-11-28',
          recordedBy: 'Dr. Sarah Bennett',
          notes: 'Teleconsultation thyroid panel review.'
        },
        {
          id: 'PAY-4003',
          receiptNumber: 'RCP-IND-4003',
          invoiceId: 'INV-IND-2026103',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          consultationType: 'In-Person Consultation',
          amount: 70.00,
          method: 'Cash',
          paymentDate: '2026-11-24',
          recordedBy: 'Dr. Sarah Bennett',
          notes: 'Partial installment ($70 of $140).'
        }
      ],
      admissions: [],
      admissionRequests: [],
      transferRequests: [],
      dischargeSummaries: [],
      additionalAccessRequests: [],
      messages: [
        {
          id: 'MSG-4001',
          recipientName: 'Julian Mercer',
          recipientRole: 'Patient (P-40101 · Private Practice)',
          category: 'Patients',
          avatar: '',
          type: 'patient',
          unread: true,
          lastMessage: 'Good morning Dr. Bennett, I brought my home blood pressure log for today’s appointment.',
          timestamp: '08:45 AM',
          history: [
            { sender: 'recipient', text: 'Good morning Dr. Bennett, I brought my home blood pressure log for today’s appointment.', time: '08:45 AM' }
          ]
        },
        {
          id: 'MSG-4002',
          recipientName: 'Nadia Boateng',
          recipientRole: 'Patient (P-40102 · Private Practice)',
          category: 'Patients',
          avatar: '',
          type: 'patient',
          unread: true,
          lastMessage: 'Hello Doctor, I am logged into the private telehealth room for 10:30 AM.',
          timestamp: '10:15 AM',
          history: [
            { sender: 'recipient', text: 'Hello Doctor, I am logged into the private telehealth room for 10:30 AM.', time: '10:15 AM' }
          ]
        },
        {
          id: 'MSG-4003',
          recipientName: 'Clara Hayes, MA',
          recipientRole: 'Private Practice Medical Assistant',
          category: 'Reception Staff',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Kwabena Osei lab results from Quest arrived and are ready for review.',
          timestamp: 'Yesterday',
          history: [
            { sender: 'recipient', text: 'Kwabena Osei lab results from Quest arrived and are ready for review.', time: 'Yesterday 04:10 PM' }
          ]
        },
        {
          id: 'MSG-4004',
          recipientName: 'Dr. Miriam Kofi, MD',
          recipientRole: 'External Ophthalmology Consultant',
          category: 'Doctors',
          avatar: '',
          type: 'team',
          unread: false,
          lastMessage: 'Thank you for referring Kwabena Osei; dilated retinal exam scheduled for Dec 8.',
          timestamp: 'Nov 25',
          history: [
            { sender: 'recipient', text: 'Thank you for referring Kwabena Osei; dilated retinal exam scheduled for Dec 8.', time: 'Nov 25 02:30 PM' }
          ]
        }
      ],
      alerts: [
        {
          id: 'ALT-4001',
          patientId: 'P-40103',
          patientName: 'Kwabena Osei',
          type: 'Elevated HbA1c & LDL Follow-up',
          description: 'Private outpatient lab panel shows HbA1c 7.3% and LDL 118 mg/dL requiring medication & nutrition review.',
          severity: 'Warning',
          time: 'Today, 08:30 AM',
          acknowledged: false,
          resolved: false,
          notes: ''
        },
        {
          id: 'ALT-4002',
          patientId: 'P-40101',
          patientName: 'Julian Mercer',
          type: 'Refill Request Pending',
          description: '90-day maintenance refill for Valsartan 160 mg awaiting physician e-signature.',
          severity: 'Warning',
          time: 'Yesterday, 05:10 PM',
          acknowledged: true,
          resolved: false,
          notes: 'Review during today’s 09:00 AM suite visit.'
        }
      ],
      activities: [
        {
          id: 'AUD-4001',
          time: 'Today 08:40 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Opened Independent Practice Workspace',
          module: 'Facility Management',
          record: 'Independent Practice (MED-DOC-001)',
          status: 'Success',
          details: 'Accessed private outpatient clinic records using single Medora ID.'
        },
        {
          id: 'AUD-4002',
          time: 'Nov 28 11:25 AM',
          user: 'Dr. Sarah Bennett',
          action: 'Completed Virtual Consultation',
          module: 'Consultations',
          record: 'CNS-4002 (Nadia Boateng)',
          status: 'Success',
          details: 'Signed telehealth SOAP note for subclinical hypothyroidism follow-up.'
        },
        {
          id: 'AUD-4003',
          time: 'Nov 24 02:30 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Issued Private e-Prescription',
          module: 'Prescriptions',
          record: 'RX-4003 (Kwabena Osei)',
          status: 'Success',
          details: 'Issued 90-day maintenance prescription for Metformin and Losartan.'
        },
        {
          id: 'AUD-4004',
          time: 'Nov 24 02:20 PM',
          user: 'Dr. Sarah Bennett',
          action: 'Dispatched External Referral',
          module: 'Tasks & Referrals',
          record: 'REF-4001 (Kwabena Osei)',
          status: 'Success',
          details: 'Sent diabetic retinopathy screening referral to Michigan Ave Retina & Eye Associates.'
        }
      ]
    }
  };

  // Support FAQs & Knowledge Base
  const supportData = {
    faqs: [
      {
        q: 'How do I switch between different healthcare facilities?',
        a: 'Click on the Facility Selector dropdown in the top bar (next to the green active indicator). Selecting another facility will immediately refresh all clinical records, patients, consultations, and alerts to that location.'
      },
      {
        q: 'How do I start an unscheduled walk-in consultation?',
        a: 'Go to the Appointments module and click the "Add Walk-in" button. Select the patient, specify the triage complaint and arrival time, and click "Register Walk-in". The record will appear immediately on today schedule.'
      },
      {
        q: 'How are clinical AI copilot suggestions handled in Consultations?',
        a: 'In the Consultation Workspace, the AI Copilot card suggests relevant ICD-10 diagnostic codes and guideline-directed interventions based on symptoms. These are simulated demonstration recommendations and require explicit physician review via Accept or Dismiss buttons.'
      },
      {
        q: 'How do I reissue or cancel a digital prescription?',
        a: 'Navigate to the Prescriptions module, locate the prescription record, and select "Cancel & Reissue". The system preserves the historical prescription in an audit trail and opens a pre-populated form to generate the revised prescription.'
      },
      {
        q: 'How does the Critical Alert Banner operate?',
        a: 'Whenever an unacknowledged Critical clinical alert exists in your active facility dataset, a light-red warning banner appears below the top bar. You can acknowledge the alert directly from the banner or click "Open Alerts Desk" to formulate an immediate plan.'
      },
      {
        q: 'Are patient records and clinical actions saved across browser reloads?',
        a: 'Yes. MEDORA uses centralized local state persistence (LocalStorage). All new appointments, clinical notes, prescriptions, tasks, referrals, messages, and alert resolutions are automatically persisted.'
      }
    ],
    categories: [
      { name: 'Appointment Management', icon: 'calendar', count: '12 guides' },
      { name: 'Patient Electronic Records', icon: 'users', count: '18 guides' },
      { name: 'Clinical Consultations & SOAP', icon: 'stethoscope', count: '15 guides' },
      { name: 'Digital e-Prescriptions', icon: 'pill', count: '10 guides' },
      { name: 'Diagnostic Orders & Lab Center', icon: 'flask', count: '14 guides' },
      { name: 'Telemedicine Virtual Visits', icon: 'video', count: '8 guides' },
      { name: 'Remote Patient Monitoring (RPM)', icon: 'activity', count: '9 guides' },
      { name: 'Account, Security & Governance', icon: 'settings', count: '11 guides' }
    ]
  };

  const contactDirectory = {
    'Patients': [
      { id: 'P-10294', name: 'Marcus Vance', role: 'Patient (P-10294 · MRN-10294)' },
      { id: 'P-10419', name: 'David Kim', role: 'Patient (P-10419 · MRN-10419)' },
      { id: 'P-10601', name: 'Olivia Wilson', role: 'Patient (P-10601 · MRN-10601)' },
      { id: 'P-10602', name: 'Ethan Brooks', role: 'Patient (P-10602 · MRN-10602)' },
      { id: 'P-10603', name: 'Charlotte Reed', role: 'Patient (P-10603 · MRN-10603)' }
    ],
    'Doctors': [
      { id: 'DOC-1', name: 'Dr. Katherine Lee, MD', role: 'Rheumatology Consultant' },
      { id: 'DOC-2', name: 'Dr. Gregory House, MD', role: 'Cardiology Specialist' },
      { id: 'DOC-3', name: 'Dr. Eric Foreman, MD', role: 'Neurology Department' }
    ],
    'Nurses': [
      { id: 'NUR-1', name: 'Brenda Moore, RN', role: 'Head Clinical Nurse - St. Jude' },
      { id: 'NUR-2', name: 'Michael Chang, BSN, RN', role: 'Inpatient Floor 4 Lead' },
      { id: 'NUR-3', name: 'Sarah Jenkins, RN', role: 'Cardiac Care Unit Nurse' }
    ],
    'Laboratory Staff': [
      { id: 'LAB-1', name: 'Elena Gomez, MLS', role: 'Senior Clinical Pathologist / Lab Supervisor' },
      { id: 'LAB-2', name: 'David Wu', role: 'Central Diagnostic Laboratory Technician' }
    ],
    'Radiology & Imaging': [
      { id: 'RAD-1', name: 'Dr. Arthur Pendelton, MD', role: 'Lead Diagnostic Radiologist' },
      { id: 'RAD-2', name: 'Jessica Hayes, RT', role: 'PACS & MRI Imaging Specialist' }
    ],
    'Pharmacy': [
      { id: 'PHARM-1', name: 'Dr. Raymond Patel, PharmD', role: 'Clinical Pharmacist' },
      { id: 'PHARM-2', name: 'Lisa Wong, RPh', role: 'Outpatient Formulary Specialist' }
    ],
    'Reception Staff': [
      { id: 'REC-1', name: 'Maria Santos', role: 'Patient Registration & Front Desk Lead' },
      { id: 'REC-2', name: 'Tyler Brooks', role: 'Central Clinical Intake Coordinator' }
    ],
    'Care Coordinators': [
      { id: 'CC-1', name: 'Angela Martin, MSW', role: 'Complex Chronic Care Coordinator' },
      { id: 'CC-2', name: 'Robert Vance, LCSW', role: 'Post-Discharge Navigator' }
    ],
    'Remote Patient Monitoring Team': [
      { id: 'RPM-1', name: 'Derek Thorne', role: 'RPM Biotelemetry Surveillance Specialist' },
      { id: 'RPM-2', name: 'Nurse Karen Diaz', role: 'Telemetry Alert Triage Nurse' }
    ],
    'Allied Health Professionals': [
      { id: 'AHP-1', name: 'Dr. Jonathan Miller, DPT', role: 'Lead Physical Therapist' },
      { id: 'AHP-2', name: 'Chloe Bennett, MS, RD', role: 'Clinical Dietitian & Nutritionist' }
    ],
    'Administration': [
      { id: 'ADM-1', name: 'Eleanor Vance', role: 'Hospital Quality & Clinical Governance Director' },
      { id: 'ADM-2', name: 'Marcus Campbell', role: 'Chief Medical Information Officer (CMIO)' }
    ]
  };

  return {
    FACILITY_THEMES,
    facilities,
    doctorProfile,
    facilityData,
    supportData,
    contactDirectory
  };
})();
