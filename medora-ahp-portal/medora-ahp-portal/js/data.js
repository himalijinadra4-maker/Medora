/**
 * MEDORA AHP PORTAL — CENTRALIZED SYNTHETIC DATA & DISCIPLINE TEMPLATES
 * All clinical records are synthetic prototype data with connected IDs.
 * Unrecorded clinical values are intentionally blank (null / '') — never zero.
 */

window.MedoraAHPData = (function() {
  'use strict';

  const TODAY = new Date().toISOString().slice(0, 10);
  function addDays(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }

  // Authorized facility contexts (AHP-P1-004)
  const FACILITIES = [
    {
      id: 'FAC-01',
      name: 'St. Jude Medical Center',
      type: 'Affiliated Hospital',
      role: 'Senior Allied Health Practitioner',
      status: 'Active',
      department: 'Rehabilitation & Allied Health',
      isPrivatePractice: false,
      address: '410 Harbor Medical Pkwy, Suite 300',
      theme: {
        primary: '#262626',
        secondary: '#F3F4F6',
        accent: '#404040',
        sidebar: '#1F1F1F',
        hover: '#2E2E2E',
        border: '#141414',
        kpiBg: '#FFFFFF',
        kpiBorder: '#D4D4D4'
      }
    },
    {
      id: 'FAC-02',
      name: 'Mercy Outpatient Rehab Clinic',
      type: 'Affiliated Clinic',
      role: 'Visiting Allied Health Clinician',
      status: 'Active',
      department: 'Outpatient Therapy Unit',
      isPrivatePractice: false,
      address: '88 Oakridge Blvd, Floor 2',
      theme: {
        primary: '#333333',
        secondary: '#EFEFEF',
        accent: '#525252',
        sidebar: '#242424',
        hover: '#333333',
        border: '#171717',
        kpiBg: '#FFFFFF',
        kpiBorder: '#CFCFCF'
      }
    },
    {
      id: 'FAC-IND',
      name: 'Independent Practice Mode',
      type: 'Authorized Private Practice',
      role: 'Principal Practitioner',
      status: 'Authorized',
      department: 'Private Clinical Practice',
      isPrivatePractice: true,
      address: '122 Elm Street, Private Suite 4B',
      theme: {
        primary: '#171717',
        secondary: '#EBEBEB',
        accent: '#404040',
        sidebar: '#171717',
        hover: '#2A2A2A',
        border: '#0A0A0A',
        kpiBg: '#FFFFFF',
        kpiBorder: '#C7C7C7'
      }
    }
  ];

  // Verified Discipline-Specific Assessment Templates (AHP-P1-006)
  // Every clinical field starts BLANK. Zero is NOT used as unknown.
  const ASSESSMENT_TEMPLATES = {
    'Physiotherapy': {
      title: 'Physiotherapy Clinical Assessment',
      version: 'MEDORA-PT-v2.1',
      fields: [
        { key: 'referralReason', label: 'Referral Reason', type: 'textarea', required: true, placeholder: 'Enter documented reason for physiotherapy referral' },
        { key: 'presentingComplaint', label: 'Presenting Complaint', type: 'textarea', required: true, placeholder: 'Describe primary musculoskeletal or mobility complaint' },
        { key: 'painLocation', label: 'Pain Location', type: 'text', required: false, placeholder: 'e.g., Right shoulder, lumbar L4-L5' },
        { key: 'painIntensity', label: 'Pain Intensity', type: 'number', unit: '0–10 NPRS', min: 0, max: 10, step: 1, required: false, placeholder: 'Unrecorded (enter 0–10)' },
        { key: 'rangeOfMotion', label: 'Range of Motion (ROM)', type: 'text', unit: 'degrees / notes', required: false, placeholder: 'e.g., Flexion 110°, Abduction 95°' },
        { key: 'muscleStrength', label: 'Muscle Strength', type: 'text', unit: 'MMT 0–5', required: false, placeholder: 'e.g., Quad 4/5, Hamstring 4/5' },
        { key: 'mobilityScale', label: 'Mobility Scale', type: 'text', required: false, placeholder: 'e.g., TUG seconds or approved scale result' },
        { key: 'balanceGait', label: 'Balance and Gait Observations', type: 'textarea', required: false, placeholder: 'Record static/dynamic balance and gait findings' },
        { key: 'functionalLimitations', label: 'Functional Limitations', type: 'textarea', required: true, placeholder: 'Describe impact on walking, transfers, stairs, or work' },
        { key: 'clinicalObservations', label: 'Clinical Observations', type: 'textarea', required: false, placeholder: 'Palpation, posture, swelling, or compensatory patterns' },
        { key: 'assessmentSummary', label: 'Assessment Summary', type: 'textarea', required: true, placeholder: 'Summarize clinical impression based on recorded findings' },
        { key: 'recommendations', label: 'Recommendations', type: 'textarea', required: true, placeholder: 'Recommended therapy frequency, modalities, or home program' }
      ]
    },
    'Psychology': {
      title: 'Psychology Clinical Assessment',
      version: 'MEDORA-PSY-v2.0',
      fields: [
        { key: 'referralReason', label: 'Referral Reason', type: 'textarea', required: true, placeholder: 'Enter documented reason for psychological referral' },
        { key: 'presentingConcerns', label: 'Presenting Concerns', type: 'textarea', required: true, placeholder: 'Patient-reported emotional, cognitive, or behavioural concerns' },
        { key: 'psychHistory', label: 'Relevant Psychological History', type: 'textarea', required: false, placeholder: 'Prior therapy, diagnoses, or relevant psychosocial context' },
        { key: 'mentalHealthFramework', label: 'Mental Health Framework', type: 'select', required: false, options: ['', 'CBT Formulation', 'ACT Framework', 'Biopsychosocial Model', 'Supportive / Integrative', 'Other Approved Framework'] },
        { key: 'moodAffect', label: 'Mood and Affect Observations', type: 'text', required: true, placeholder: 'Describe observed mood and affect' },
        { key: 'behaviouralObservations', label: 'Behavioural Observations', type: 'textarea', required: false, placeholder: 'Speech, eye contact, psychomotor activity, engagement' },
        { key: 'functionalImpact', label: 'Functional Impact', type: 'textarea', required: true, placeholder: 'Impact on daily routine, relationships, sleep, or work' },
        { key: 'riskAssessment', label: 'Risk Assessment', type: 'select', required: true, options: ['', 'No acute risk identified at interview', 'Low — Safety monitoring advised', 'Moderate — Care team escalation required', 'High — Immediate clinical escalation required'] },
        { key: 'clinicalObservations', label: 'Clinical Observations', type: 'textarea', required: false, placeholder: 'Additional formulation notes' },
        { key: 'assessmentSummary', label: 'Assessment Summary', type: 'textarea', required: true, placeholder: 'Summary formulation without auto-generated scores' },
        { key: 'recommendations', label: 'Recommendations', type: 'textarea', required: true, placeholder: 'Recommended psychological interventions and review interval' }
      ]
    },
    'Speech Therapy': {
      title: 'Speech & Language Pathology Assessment',
      version: 'MEDORA-SLP-v1.8',
      fields: [
        { key: 'referralReason', label: 'Referral Reason', type: 'textarea', required: true, placeholder: 'Enter documented reason for speech therapy referral' },
        { key: 'communicationConcerns', label: 'Communication Concerns', type: 'textarea', required: true, placeholder: 'Describe speech, language, swallowing, or voice concerns' },
        { key: 'speechHistory', label: 'Speech and Language History', type: 'textarea', required: false, placeholder: 'Onset, prior therapy, developmental or neurological history' },
        { key: 'articulation', label: 'Articulation Assessment', type: 'textarea', required: false, placeholder: 'Document phoneme accuracy and intelligibility observations' },
        { key: 'phoneticTool', label: 'Phonetic Diagnostic Tool', type: 'text', required: false, placeholder: 'Name of approved phonetic tool used (if any)' },
        { key: 'receptiveLanguage', label: 'Receptive Language', type: 'textarea', required: false, placeholder: 'Comprehension of instructions, vocabulary, and syntax' },
        { key: 'expressiveLanguage', label: 'Expressive Language', type: 'textarea', required: false, placeholder: 'Word finding, sentence structure, and discourse' },
        { key: 'fluencyObservations', label: 'Fluency Observations', type: 'text', required: false, placeholder: 'Rate, rhythm, disfluencies observed' },
        { key: 'voiceObservations', label: 'Voice Observations', type: 'text', required: false, placeholder: 'Pitch, loudness, vocal quality, breath support' },
        { key: 'clinicalFindings', label: 'Clinical Findings', type: 'textarea', required: true, placeholder: 'Summarize objective communication findings' },
        { key: 'recommendations', label: 'Recommendations', type: 'textarea', required: true, placeholder: 'Therapy focus, communication aids, or family guidance' }
      ]
    },
    'Dietitian': {
      title: 'Dietetic & Nutritional Assessment',
      version: 'MEDORA-DT-v2.0',
      fields: [
        { key: 'referralReason', label: 'Referral Reason', type: 'textarea', required: true, placeholder: 'Enter documented reason for nutrition referral' },
        { key: 'dietaryHistory', label: 'Dietary History', type: 'textarea', required: true, placeholder: 'Typical meal pattern, appetite, and fluid intake' },
        { key: 'foodAllergies', label: 'Food Allergies and Intolerances', type: 'text', required: false, placeholder: 'List confirmed allergies, intolerances, or "None reported"' },
        { key: 'height', label: 'Height', type: 'number', unit: 'cm', min: 30, max: 250, step: 0.1, required: false, placeholder: 'Unrecorded (cm)' },
        { key: 'weight', label: 'Weight', type: 'number', unit: 'kg', min: 1, max: 350, step: 0.1, required: false, placeholder: 'Unrecorded (kg)' },
        { key: 'nutritionalAssessment', label: 'Nutritional Assessment', type: 'textarea', required: true, placeholder: 'Summarize adequacy, micronutrient risks, and clinical context' },
        { key: 'dietaryRestrictions', label: 'Dietary Restrictions', type: 'text', required: false, placeholder: 'Cultural, medical, or texture-modified restrictions' },
        { key: 'nutritionalConcerns', label: 'Nutritional Concerns', type: 'textarea', required: false, placeholder: 'Unintentional weight change, dysphagia risk, glycemic control' },
        { key: 'assessmentSummary', label: 'Assessment Summary', type: 'textarea', required: true, placeholder: 'Summarize dietetic impression' },
        { key: 'recommendations', label: 'Recommendations', type: 'textarea', required: true, placeholder: 'Dietary goals, meal plan guidance, and follow-up schedule' }
      ]
    },
    'Occupational Therapy': {
      title: 'Occupational Therapy Clinical Assessment',
      version: 'MEDORA-OT-v1.9',
      fields: [
        { key: 'referralReason', label: 'Referral Reason', type: 'textarea', required: true, placeholder: 'Enter documented reason for OT referral' },
        { key: 'adls', label: 'Activities of Daily Living (ADLs)', type: 'textarea', required: true, placeholder: 'Bathing, dressing, toileting, feeding, grooming status' },
        { key: 'fineMotor', label: 'Fine Motor Skills', type: 'text', required: false, placeholder: 'Grip, pinch, dexterity, handwriting observations' },
        { key: 'grossMotor', label: 'Gross Motor Skills', type: 'text', required: false, placeholder: 'Upper limb reach, transfers, postural control' },
        { key: 'functionalIndependence', label: 'Functional Independence', type: 'textarea', required: true, placeholder: 'Level of assistance required for daily tasks' },
        { key: 'sensoryObservations', label: 'Sensory Observations', type: 'text', required: false, placeholder: 'Tactile, visual, proprioceptive, or vestibular notes' },
        { key: 'environmentalBarriers', label: 'Environmental Barriers', type: 'textarea', required: false, placeholder: 'Home, workplace, or mobility access barriers' },
        { key: 'assistiveDevices', label: 'Assistive Device Requirements', type: 'text', required: false, placeholder: 'e.g., Grab bars, walker, adaptive cutlery' },
        { key: 'clinicalObservations', label: 'Clinical Observations', type: 'textarea', required: false, placeholder: 'Additional task performance notes' },
        { key: 'recommendations', label: 'Recommendations', type: 'textarea', required: true, placeholder: 'Equipment, home modification, or therapy recommendations' }
      ]
    }
  };

  // Demo AHP Accounts — each with a verified registered discipline (AHP-P1-001 / AHP-P1-002)
  const AHP_USERS = [
    {
      id: 'AHP-PT-1042',
      email: 'elena.vance@stjude-health.org',
      password: 'AhpPortal2026!',
      fullName: 'Elena Vance',
      title: 'PT, DPT',
      phone: '+1 (555) 234-8910',
      discipline: 'Physiotherapy',
      subSpecialty: 'Orthopedic & Neuro-Rehabilitation',
      registrationNumber: 'PT-IL-88412',
      registrationCouncil: 'Illinois Physical Therapy Licensing Board',
      verificationStatus: 'Verified',
      independentPracticeAuthorized: true,
      independentPracticeInfo: 'Vance Mobility & Rehab Practice — Authorized Telehealth & In-person',
      facilityIds: ['FAC-01', 'FAC-02', 'FAC-IND'],
      workingHours: { days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: '08:30', end: '17:00', availability: 'Available' }
    },
    {
      id: 'AHP-PSY-2018',
      email: 'marcus.chen@stjude-health.org',
      password: 'AhpPortal2026!',
      fullName: 'Marcus Chen',
      title: 'MSc, ClinPsy',
      phone: '+1 (555) 491-3302',
      discipline: 'Psychology',
      subSpecialty: 'Health & Behavioural Psychology',
      registrationNumber: 'PSY-IL-44219',
      registrationCouncil: 'Clinical Psychology Registration Council',
      verificationStatus: 'Verified',
      independentPracticeAuthorized: true,
      independentPracticeInfo: 'Chen Behavioural Health — Telehealth Only',
      facilityIds: ['FAC-01', 'FAC-IND'],
      workingHours: { days: ['Mon', 'Tue', 'Thu', 'Fri'], start: '09:00', end: '16:30', availability: 'Available' }
    },
    {
      id: 'AHP-SLP-3055',
      email: 'ananya.patel@stjude-health.org',
      password: 'AhpPortal2026!',
      fullName: 'Ananya Patel',
      title: 'SLP, CCC',
      phone: '+1 (555) 612-7741',
      discipline: 'Speech Therapy',
      subSpecialty: 'Adult Neuro-Communication & Voice',
      registrationNumber: 'SLP-IL-71904',
      registrationCouncil: 'Speech-Language Pathology Board',
      verificationStatus: 'Verified',
      independentPracticeAuthorized: false,
      independentPracticeInfo: 'Not authorized for independent practice',
      facilityIds: ['FAC-01', 'FAC-02'],
      workingHours: { days: ['Mon', 'Tue', 'Wed', 'Thu'], start: '08:00', end: '16:00', availability: 'Available' }
    },
    {
      id: 'AHP-DT-4091',
      email: 'sophie.kim@stjude-health.org',
      password: 'AhpPortal2026!',
      fullName: 'Sophie Kim',
      title: 'RD, LDN',
      phone: '+1 (555) 703-1182',
      discipline: 'Dietitian',
      subSpecialty: 'Clinical Nutrition & Metabolic Care',
      registrationNumber: 'RD-IL-50321',
      registrationCouncil: 'Commission on Dietetic Registration',
      verificationStatus: 'Verified',
      independentPracticeAuthorized: true,
      independentPracticeInfo: 'Kim Clinical Nutrition Services',
      facilityIds: ['FAC-01', 'FAC-02', 'FAC-IND'],
      workingHours: { days: ['Mon', 'Wed', 'Fri'], start: '09:00', end: '17:00', availability: 'Available' }
    },
    {
      id: 'AHP-OT-5024',
      email: 'rafael.gomez@stjude-health.org',
      password: 'AhpPortal2026!',
      fullName: 'Rafael Gomez',
      title: 'OTR/L',
      phone: '+1 (555) 890-4451',
      discipline: 'Occupational Therapy',
      subSpecialty: 'Functional Independence & Hand Rehab',
      registrationNumber: 'OT-IL-62811',
      registrationCouncil: 'Occupational Therapy Licensing Board',
      verificationStatus: 'Verified',
      independentPracticeAuthorized: false,
      independentPracticeInfo: 'Not authorized for independent practice',
      facilityIds: ['FAC-01', 'FAC-02'],
      workingHours: { days: ['Tue', 'Wed', 'Thu', 'Fri'], start: '08:30', end: '16:30', availability: 'Available' }
    }
  ];

  // Authorized Care Team Directory (for Messaging & Outgoing Referrals)
  const CARE_TEAM = [
    { id: 'DOC-101', name: 'Dr. Sarah Bennett', role: 'Doctor', specialty: 'Internal Medicine', facilityIds: ['FAC-01', 'FAC-02'] },
    { id: 'DOC-102', name: 'Dr. David Miller', role: 'Doctor', specialty: 'Orthopedic Surgery', facilityIds: ['FAC-01'] },
    { id: 'NUR-201', name: 'Nurse Hannah Brooks', role: 'Nurse', specialty: 'Rehab Care Coordinator', facilityIds: ['FAC-01', 'FAC-02'] },
    { id: 'PHM-301', name: 'Omar Farooq', role: 'Pharmacist', specialty: 'Clinical Pharmacy', facilityIds: ['FAC-01'] },
    { id: 'AHP-PSY-2018', name: 'Marcus Chen', role: 'AHP — Psychology', specialty: 'Health Psychology', facilityIds: ['FAC-01', 'FAC-IND'] },
    { id: 'AHP-SLP-3055', name: 'Ananya Patel', role: 'AHP — Speech Therapy', specialty: 'Speech Pathology', facilityIds: ['FAC-01', 'FAC-02'] },
    { id: 'AHP-DT-4091', name: 'Sophie Kim', role: 'AHP — Dietitian', specialty: 'Clinical Nutrition', facilityIds: ['FAC-01', 'FAC-02', 'FAC-IND'] },
    { id: 'AHP-OT-5024', name: 'Rafael Gomez', role: 'AHP — Occupational Therapy', specialty: 'Hand Rehab', facilityIds: ['FAC-01', 'FAC-02'] }
  ];

  function buildInitialState() {
    return {
      patients: [
        {
          id: 'P-1001',
          mrn: 'MRN-2026-1001',
          name: 'Margaret Holloway',
          age: 64,
          gender: 'Female',
          dob: '1962-04-18',
          phone: '+1 (555) 201-4410',
          facilityId: 'FAC-01',
          referralId: 'REF-2026-001',
          referralReason: 'Post-total knee arthroplasty mobility rehabilitation',
          referringProfessional: 'Dr. David Miller',
          careProgram: 'Orthopedic Joint Recovery Pathway',
          overallCarePlan: 'OCP-401: Restore independent ambulation within 10 weeks post-op',
          status: 'Active',
          alerts: ['Fall Risk — Moderate', 'Penicillin Allergy'],
          medicalHistory: 'Right TKA (2 weeks post-op), controlled hypertension, mild osteoarthritis left knee.',
          consentScope: 'Full Rehabilitation Record',
          accessStatus: 'Granted',
          restrictedSections: []
        },
        {
          id: 'P-1002',
          mrn: 'MRN-2026-1002',
          name: 'Daniel Okafor',
          age: 42,
          gender: 'Male',
          dob: '1984-09-03',
          phone: '+1 (555) 318-9921',
          facilityId: 'FAC-01',
          referralId: 'REF-2026-002',
          referralReason: 'Chronic lumbar pain and functional conditioning',
          referringProfessional: 'Dr. Sarah Bennett',
          careProgram: 'Chronic Pain Management Program',
          overallCarePlan: 'OCP-402: Multidisciplinary pain self-management & return to work',
          status: 'Active',
          alerts: ['Consent Restriction — Psych Notes Hidden'],
          medicalHistory: 'L4-L5 disc bulge (MRI 2026), no surgical indication.',
          consentScope: 'Limited Clinical Share',
          accessStatus: 'Restricted',
          restrictedSections: ['Medical History — Sensitive Psych', 'Prior External Records']
        },
        {
          id: 'P-1003',
          mrn: 'MRN-2026-1003',
          name: 'Priya Nair',
          age: 35,
          gender: 'Female',
          dob: '1991-01-27',
          phone: '+1 (555) 442-1190',
          facilityId: 'FAC-01',
          referralId: 'REF-2026-003',
          referralReason: 'Post-stroke communication & balance follow-up',
          referringProfessional: 'Dr. Sarah Bennett',
          careProgram: 'Neuro-Rehabilitation Outpatient Track',
          overallCarePlan: 'OCP-403: Coordinated PT/SLP/OT outpatient recovery plan',
          status: 'Active',
          alerts: ['Dysphagia Precautions'],
          medicalHistory: 'Mild left ischemic stroke (3 months prior), steady outpatient recovery.',
          consentScope: 'Full Multidisciplinary Rehab',
          accessStatus: 'Granted',
          restrictedSections: []
        },
        {
          id: 'P-1004',
          mrn: 'MRN-2026-1004',
          name: 'Thomas Lindqvist',
          age: 58,
          gender: 'Male',
          dob: '1968-11-12',
          phone: '+1 (555) 559-7022',
          facilityId: 'FAC-02',
          referralId: 'REF-2026-004',
          referralReason: 'Rotator cuff impingement outpatient therapy',
          referringProfessional: 'Dr. David Miller',
          careProgram: 'Upper Limb Rehab Clinic',
          overallCarePlan: 'OCP-510: Non-operative shoulder rehabilitation',
          status: 'Active',
          alerts: [],
          medicalHistory: 'Right supraspinatus tendinopathy, no comorbidities.',
          consentScope: 'Outpatient Therapy Only',
          accessStatus: 'Granted',
          restrictedSections: []
        },
        {
          id: 'P-1005',
          mrn: 'MRN-2026-1005',
          name: 'Claire Dubois',
          age: 29,
          gender: 'Female',
          dob: '1997-06-15',
          phone: '+1 (555) 680-3341',
          facilityId: 'FAC-IND',
          referralId: 'REF-2026-005',
          referralReason: 'Post-ankle sprain return-to-running rehab',
          referringProfessional: 'Self-Referred (Direct Access)',
          careProgram: 'Private Practice Mobility Program',
          overallCarePlan: 'OCP-IND-01: Safe return to recreational running',
          status: 'Active',
          alerts: [],
          medicalHistory: 'Grade II lateral ankle sprain (4 weeks prior).',
          consentScope: 'Private Practice Consent',
          accessStatus: 'Granted',
          restrictedSections: []
        }
      ],

      referrals: [
        {
          id: 'REF-2026-001',
          direction: 'Incoming',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          mrn: 'MRN-2026-1001',
          referringProfessional: 'Dr. David Miller',
          referredTo: 'Physiotherapy — Elena Vance',
          receivingDiscipline: 'Physiotherapy',
          reason: 'Post-total knee arthroplasty mobility rehabilitation',
          clinicalSummary: 'Right TKA completed 2 weeks ago. Surgical incision healing well. Approved for progressive ROM and gait training.',
          overallCarePlan: 'OCP-401: Restore independent ambulation within 10 weeks post-op',
          priority: 'High',
          date: addDays(-6),
          status: 'Accepted',
          documents: ['TKA_Discharge_Summary.pdf']
        },
        {
          id: 'REF-2026-006',
          direction: 'Incoming',
          facilityId: 'FAC-01',
          patientId: 'P-1006',
          patientName: 'Arthur Pendelton',
          mrn: 'MRN-2026-1006',
          referringProfessional: 'Dr. Sarah Bennett',
          referredTo: 'Physiotherapy — Elena Vance',
          receivingDiscipline: 'Physiotherapy',
          reason: 'Deconditioning and balance assessment following pneumonia admission',
          clinicalSummary: '71M discharged 4 days ago. Ambulating short distances with standby assist. Requesting baseline mobility assessment and fall-prevention plan.',
          overallCarePlan: 'OCP-415: Post-acute cardiopulmonary recovery',
          priority: 'Urgent',
          date: TODAY,
          status: 'Pending',
          documents: ['Hospital_Discharge_Note.pdf'],
          patientSnapshot: {
            id: 'P-1006',
            mrn: 'MRN-2026-1006',
            name: 'Arthur Pendelton',
            age: 71,
            gender: 'Male',
            dob: '1955-02-09',
            phone: '+1 (555) 720-6641',
            careProgram: 'Post-Acute Recovery Pathway',
            alerts: ['Fall Risk — High'],
            medicalHistory: 'Recent community-acquired pneumonia, mild COPD.',
            consentScope: 'Full Rehabilitation Record',
            accessStatus: 'Granted',
            restrictedSections: []
          }
        },
        {
          id: 'REF-2026-004',
          direction: 'Incoming',
          facilityId: 'FAC-02',
          patientId: 'P-1004',
          patientName: 'Thomas Lindqvist',
          mrn: 'MRN-2026-1004',
          referringProfessional: 'Dr. David Miller',
          referredTo: 'Physiotherapy — Elena Vance',
          receivingDiscipline: 'Physiotherapy',
          reason: 'Rotator cuff impingement outpatient therapy',
          clinicalSummary: 'Persistent right shoulder pain with overhead reach. No red flags.',
          overallCarePlan: 'OCP-510: Non-operative shoulder rehabilitation',
          priority: 'Routine',
          date: addDays(-4),
          status: 'Accepted',
          documents: ['Shoulder_Ultrasound.pdf']
        },
        {
          id: 'REF-2026-007',
          direction: 'Outgoing',
          facilityId: 'FAC-01',
          patientId: 'P-1003',
          patientName: 'Priya Nair',
          mrn: 'MRN-2026-1003',
          referringProfessional: 'Elena Vance (PT, DPT)',
          referredTo: 'Ananya Patel (SLP, CCC)',
          receivingDiscipline: 'Speech Therapy',
          receivingFacility: 'St. Jude Medical Center',
          reason: 'Coordinated expressive language and dysphagia check',
          clinicalSummary: 'Patient making strong mobility progress; intermittent word-finding hesitation noted during sessions.',
          priority: 'Routine',
          date: addDays(-2),
          status: 'Submitted',
          documents: []
        }
      ],

      assessments: [
        {
          id: 'ASM-2026-101',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          mrn: 'MRN-2026-1001',
          discipline: 'Physiotherapy',
          assessmentType: 'Physiotherapy Clinical Assessment',
          date: addDays(-5),
          professional: 'Elena Vance',
          professionalId: 'AHP-PT-1042',
          status: 'Submitted',
          data: {
            referralReason: 'Post-total knee arthroplasty mobility rehabilitation',
            presentingComplaint: 'Stiffness and soreness in right knee after walking',
            painLocation: 'Right anterior knee',
            painIntensity: '4',
            rangeOfMotion: 'Flexion 95°, Extension -5°',
            muscleStrength: 'Quadriceps 3+/5',
            mobilityScale: 'Ambulating 15m with rolling walker',
            balanceGait: 'Mild antalgic gait on right',
            functionalLimitations: 'Unable to ascend stairs independently',
            clinicalObservations: 'Minimal swelling, clean incision site',
            assessmentSummary: 'Progressing as expected at week 2 post-TKA.',
            recommendations: 'Twice-weekly PT focusing on knee ROM and quad activation.'
          },
          amendments: []
        }
      ],

      sessionNotes: [
        {
          id: 'SN-2026-201',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          linkedSessionId: 'SES-2026-301',
          sessionDate: addDays(-2),
          linkedPlanId: 'TP-2026-01',
          interventions: 'Heel slides, isometric quad sets, assisted gait training (20m).',
          patientResponse: 'Tolerated well with mild fatigue at end of session.',
          clinicalObservations: 'Improved confidence during pivot transfers.',
          nextSteps: 'Progress to step-up exercises if tolerated.',
          attachments: []
        }
      ],

      progressNotes: [
        {
          id: 'PN-2026-101',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          linkedPlanId: 'TP-2026-01',
          reviewDate: addDays(-1),
          goalProgress: 'Knee flexion progressing toward target.',
          observedChanges: 'Less guarding during transfers.',
          challenges: 'Mild morning stiffness.',
          recommendations: 'Continue current twice-weekly schedule.',
          nextReviewDate: addDays(13)
        }
      ],

      attachments: [
        { id: 'ATT-001', facilityId: 'FAC-01', patientId: 'P-1001', patientName: 'Margaret Holloway', fileName: 'TKA_Discharge_Summary.pdf', category: 'Referral Document', uploadedBy: 'Dr. David Miller', date: addDays(-6) }
      ],

      therapyPlans: [
        {
          id: 'TP-2026-01',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          mrn: 'MRN-2026-1001',
          linkedAssessmentId: 'ASM-2026-101',
          linkedOverallCarePlan: 'OCP-401: Restore independent ambulation within 10 weeks post-op',
          title: 'Post-TKA Mobility & Gait Recovery Plan',
          discipline: 'Physiotherapy',
          objectives: 'Improve right knee ROM, restore quad strength, and achieve safe stair navigation.',
          interventions: 'ROM exercises, progressive resistance, gait and balance retraining.',
          startDate: addDays(-5),
          expectedEndDate: addDays(45),
          frequency: '2x / week',
          duration: '45 min',
          reviewDate: addDays(9),
          instructions: 'Ice for 15 min post-session; monitor incision.',
          status: 'Active',
          sessionsCompleted: 1,
          closureReason: '',
          outcomeSummary: '',
          goals: [
            { id: 'G-1', description: 'Achieve 115° active right knee flexion', baseline: '95° flexion', expectedOutcome: '115° flexion', targetDate: addDays(25), progressStatus: 'In Progress' },
            { id: 'G-2', description: 'Ambulate 50m independently with single-point cane', baseline: '15m with walker', expectedOutcome: '50m with cane', targetDate: addDays(35), progressStatus: 'In Progress' }
          ]
        },
        {
          id: 'TP-2026-02',
          facilityId: 'FAC-02',
          patientId: 'P-1004',
          patientName: 'Thomas Lindqvist',
          mrn: 'MRN-2026-1004',
          linkedAssessmentId: '',
          linkedOverallCarePlan: 'OCP-510: Non-operative shoulder rehabilitation',
          title: 'Rotator Cuff Strengthening Plan',
          discipline: 'Physiotherapy',
          objectives: 'Reduce overhead impingement discomfort and restore scapular control.',
          interventions: 'Scapular stabilization, thoracic mobility, progressive band work.',
          startDate: addDays(-3),
          expectedEndDate: addDays(30),
          frequency: '1x / week',
          duration: '45 min',
          reviewDate: addDays(11),
          instructions: 'Avoid heavy overhead lifting during phase 1.',
          status: 'Active',
          sessionsCompleted: 0,
          closureReason: '',
          outcomeSummary: '',
          goals: [
            { id: 'G-3', description: 'Pain-controlled shoulder elevation above 130°', baseline: 'Unrecorded', expectedOutcome: 'Comfortable overhead reach', targetDate: addDays(28), progressStatus: 'Not Started' }
          ]
        },
        {
          id: 'TP-2026-03',
          facilityId: 'FAC-IND',
          patientId: 'P-1005',
          patientName: 'Claire Dubois',
          mrn: 'MRN-2026-1005',
          linkedAssessmentId: '',
          linkedOverallCarePlan: 'OCP-IND-01: Safe return to recreational running',
          title: 'Lateral Ankle Proprioception Program',
          discipline: 'Physiotherapy',
          objectives: 'Restore single-leg balance and graded plyometric tolerance.',
          interventions: 'Balance board drills, calf strengthening, return-to-run progression.',
          startDate: addDays(-4),
          expectedEndDate: addDays(24),
          frequency: '1x / week',
          duration: '45 min',
          reviewDate: addDays(7),
          instructions: 'Log any swelling following run-walk intervals.',
          status: 'Active',
          sessionsCompleted: 0,
          closureReason: '',
          outcomeSummary: '',
          goals: [
            { id: 'G-4', description: 'Complete 20-minute continuous jog without instability', baseline: 'Walk-only', expectedOutcome: '20 min steady jog', targetDate: addDays(22), progressStatus: 'In Progress' }
          ]
        }
      ],

      sessions: [
        {
          id: 'SES-2026-301',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          mrn: 'MRN-2026-1001',
          planId: 'TP-2026-01',
          type: 'Rehab Follow-up',
          date: addDays(-2),
          startTime: '09:30',
          duration: 45,
          mode: 'In-person',
          location: 'Rehab Gym — Bay 2',
          professionalId: 'AHP-PT-1042',
          professionalName: 'Elena Vance',
          instructions: 'Review ROM and gait progression.',
          status: 'Completed',
          cancelReason: '',
          notesCompleted: true
        },
        {
          id: 'SES-2026-302',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          mrn: 'MRN-2026-1001',
          planId: 'TP-2026-01',
          type: 'Gait & Mobility Training',
          date: TODAY,
          startTime: '10:00',
          duration: 45,
          mode: 'In-person',
          location: 'Rehab Gym — Bay 1',
          professionalId: 'AHP-PT-1042',
          professionalName: 'Elena Vance',
          instructions: 'Check knee swelling before step-up drills.',
          status: 'Scheduled',
          cancelReason: '',
          notesCompleted: false
        },
        {
          id: 'SES-2026-303',
          facilityId: 'FAC-01',
          patientId: 'P-1002',
          patientName: 'Daniel Okafor',
          mrn: 'MRN-2026-1002',
          planId: '',
          type: 'Virtual Check-in',
          date: TODAY,
          startTime: '13:30',
          duration: 30,
          mode: 'Virtual',
          location: 'MEDORA Telehealth Room',
          professionalId: 'AHP-PT-1042',
          professionalName: 'Elena Vance',
          instructions: 'Home exercise adherence review.',
          status: 'Scheduled',
          cancelReason: '',
          notesCompleted: false
        },
        {
          id: 'SES-2026-304',
          facilityId: 'FAC-01',
          patientId: 'P-1003',
          patientName: 'Priya Nair',
          mrn: 'MRN-2026-1003',
          planId: '',
          type: 'Neuro-Rehab Telehealth',
          date: addDays(1),
          startTime: '11:00',
          duration: 45,
          mode: 'Virtual',
          location: 'MEDORA Telehealth Room',
          professionalId: 'AHP-PT-1042',
          professionalName: 'Elena Vance',
          instructions: 'Verify caregiver presence for standing balance check.',
          status: 'Scheduled',
          cancelReason: '',
          notesCompleted: false
        },
        {
          id: 'SES-2026-305',
          facilityId: 'FAC-02',
          patientId: 'P-1004',
          patientName: 'Thomas Lindqvist',
          mrn: 'MRN-2026-1004',
          planId: 'TP-2026-02',
          type: 'Upper Limb Therapy',
          date: TODAY,
          startTime: '14:00',
          duration: 45,
          mode: 'In-person',
          location: 'Mercy Clinic Room 4',
          professionalId: 'AHP-PT-1042',
          professionalName: 'Elena Vance',
          instructions: 'Focus on scapular control exercises.',
          status: 'Scheduled',
          cancelReason: '',
          notesCompleted: false
        },
        {
          id: 'SES-2026-306',
          facilityId: 'FAC-IND',
          patientId: 'P-1005',
          patientName: 'Claire Dubois',
          mrn: 'MRN-2026-1005',
          planId: 'TP-2026-03',
          type: 'Virtual Movement Check',
          date: TODAY,
          startTime: '16:00',
          duration: 30,
          mode: 'Virtual',
          location: 'Private Practice Telehealth',
          professionalId: 'AHP-PT-1042',
          professionalName: 'Elena Vance',
          instructions: 'Assess single-leg hop form on camera.',
          status: 'Scheduled',
          cancelReason: '',
          notesCompleted: false
        }
      ],

      tasks: [
        {
          id: 'TSK-2026-01',
          facilityId: 'FAC-01',
          title: 'Update discharge mobility summary for Ortho rounds',
          description: 'Provide brief ROM and walker status update for Dr. Miller prior to Friday clinic.',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          assignedBy: 'Dr. David Miller',
          relatedCarePlan: 'OCP-401',
          priority: 'High',
          assignedDate: addDays(-2),
          dueDate: addDays(1),
          status: 'Assigned',
          notes: []
        },
        {
          id: 'TSK-2026-02',
          facilityId: 'FAC-01',
          title: 'Verify caregiver home-safety checklist',
          description: 'Confirm dysphagia and balance precautions communicated to family.',
          patientId: 'P-1003',
          patientName: 'Priya Nair',
          assignedBy: 'Nurse Hannah Brooks',
          relatedCarePlan: 'OCP-403',
          priority: 'High',
          assignedDate: addDays(-5),
          dueDate: addDays(-1),
          status: 'In Progress',
          notes: ['Left voicemail with family contact.']
        },
        {
          id: 'TSK-2026-03',
          facilityId: 'FAC-02',
          title: 'Send band exercise PDF to clinic reception',
          description: 'Provide printed home-exercise handout for patient checkout.',
          patientId: 'P-1004',
          patientName: 'Thomas Lindqvist',
          assignedBy: 'Dr. David Miller',
          relatedCarePlan: 'OCP-510',
          priority: 'Routine',
          assignedDate: addDays(-1),
          dueDate: addDays(2),
          status: 'Assigned',
          notes: []
        }
      ],

      messages: [
        {
          id: 'MSG-TH-1',
          facilityId: 'FAC-01',
          participantId: 'DOC-102',
          participantName: 'Dr. David Miller',
          participantRole: 'Doctor — Orthopedic Surgery',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          unread: 1,
          thread: [
            { sender: 'Dr. David Miller', isMe: false, text: 'Hi Elena, please let me know how Margaret tolerates knee flexion past 100° this week.', time: '09:12 AM' }
          ]
        },
        {
          id: 'MSG-TH-2',
          facilityId: 'FAC-01',
          participantId: 'NUR-201',
          participantName: 'Nurse Hannah Brooks',
          participantRole: 'Nurse — Rehab Coordinator',
          patientId: 'P-1003',
          patientName: 'Priya Nair',
          unread: 0,
          thread: [
            { sender: 'Nurse Hannah Brooks', isMe: false, text: 'Priya’s family confirmed availability for the telehealth session tomorrow.', time: 'Yesterday' },
            { sender: 'Elena Vance', isMe: true, text: 'Thanks Hannah, I will review standing balance precautions with them on the call.', time: 'Yesterday' }
          ]
        },
        {
          id: 'MSG-TH-3',
          facilityId: 'FAC-02',
          participantId: 'DOC-101',
          participantName: 'Dr. Sarah Bennett',
          participantRole: 'Doctor — Internal Medicine',
          patientId: 'P-1004',
          patientName: 'Thomas Lindqvist',
          unread: 1,
          thread: [
            { sender: 'Dr. Sarah Bennett', isMe: false, text: 'Thomas reported improved sleep after starting shoulder mobility drills.', time: '08:40 AM' }
          ]
        }
      ],

      consents: [
        {
          id: 'CNS-2026-001',
          facilityId: 'FAC-01',
          patientId: 'P-1001',
          patientName: 'Margaret Holloway',
          mrn: 'MRN-2026-1001',
          scope: 'Full Rehabilitation Record',
          consentMethod: 'Signed Digital Form',
          accessStatus: 'Approved',
          grantedDate: addDays(-10),
          expiryDate: addDays(170),
          purpose: 'Post-operative physiotherapy care coordination',
          permitted: ['Demographics', 'Orthopedic Referral Summary', 'Care Plan', 'Assessments & Therapy Notes'],
          restricted: [],
          history: [{ date: addDays(-10), event: 'Patient signed full rehab consent at intake.' }]
        },
        {
          id: 'CNS-2026-002',
          facilityId: 'FAC-01',
          patientId: 'P-1002',
          patientName: 'Daniel Okafor',
          mrn: 'MRN-2026-1002',
          scope: 'Limited Clinical Share',
          consentMethod: 'Patient Portal',
          accessStatus: 'Rejected / Restricted',
          grantedDate: addDays(-14),
          expiryDate: addDays(90),
          purpose: 'Musculoskeletal physiotherapy only',
          permitted: ['Demographics', 'Current Referral Reason', 'Active Therapy Notes'],
          restricted: ['Medical History — Sensitive Psych', 'Prior External Records'],
          history: [{ date: addDays(-14), event: 'Patient restricted sensitive psychological history and external records.' }]
        },
        {
          id: 'CNS-2026-003',
          facilityId: 'FAC-01',
          patientId: 'P-1003',
          patientName: 'Priya Nair',
          mrn: 'MRN-2026-1003',
          scope: 'Multidisciplinary Rehab Share',
          consentMethod: 'In-Person Verification',
          accessStatus: 'Pending',
          grantedDate: addDays(-1),
          expiryDate: addDays(180),
          purpose: 'Coordinated PT/SLP/OT outpatient neuro-rehab access',
          permitted: ['Demographics', 'Current Referral Reason'],
          restricted: ['Full Historical Notes (awaiting final sign-off)'],
          history: [{ date: addDays(-1), event: 'Extended multidisciplinary consent form awaiting patient confirmation.' }]
        },
        {
          id: 'CNS-2026-004',
          facilityId: 'FAC-02',
          patientId: 'P-1004',
          patientName: 'Thomas Lindqvist',
          mrn: 'MRN-2026-1004',
          scope: 'Outpatient Therapy Only',
          consentMethod: 'Signed Paper Scan',
          accessStatus: 'Approved',
          grantedDate: addDays(-4),
          expiryDate: addDays(120),
          purpose: 'Outpatient shoulder rehabilitation',
          permitted: ['Demographics', 'Imaging Summary', 'Therapy Plan', 'Session Notes'],
          restricted: [],
          history: [{ date: addDays(-4), event: 'Outpatient consent verified by Mercy Clinic Reception.' }]
        },
        {
          id: 'CNS-2026-005',
          facilityId: 'FAC-IND',
          patientId: 'P-1005',
          patientName: 'Claire Dubois',
          mrn: 'MRN-2026-1005',
          scope: 'Private Practice Consent',
          consentMethod: 'Signed Digital Form',
          accessStatus: 'Approved',
          grantedDate: addDays(-6),
          expiryDate: addDays(180),
          purpose: 'Independent practice physiotherapy & telehealth',
          permitted: ['Demographics', 'Assessments & Notes', 'Therapy Plan'],
          restricted: [],
          history: [{ date: addDays(-6), event: 'Private practice digital consent signed.' }]
        }
      ],

      accessRequests: [
        {
          id: 'REQ-CNS-01',
          facilityId: 'FAC-01',
          patientId: 'P-1002',
          patientName: 'Daniel Okafor',
          mrn: 'MRN-2026-1002',
          requestedInfo: 'Prior External Records (lumbar MRI report)',
          purpose: 'Confirm imaging findings before progressing core loading',
          justification: 'Baseline diagnostic summary assists safe exercise prescription.',
          duration: '30 Days',
          submittedDate: addDays(-2),
          status: 'Pending'
        }
      ],

      notifications: [
        { id: 'NTF-1', facilityId: 'FAC-01', type: 'referral', severity: 'critical', title: 'New Urgent Referral: Arthur Pendelton', detail: 'Balance & deconditioning assessment requested by Dr. Sarah Bennett.', time: '15 min ago', read: false, route: 'referrals' },
        { id: 'NTF-2', facilityId: 'FAC-01', type: 'session', severity: 'info', title: 'Upcoming Session at 10:00', detail: 'Margaret Holloway — Gait & Mobility Training (In-person).', time: 'Today', read: false, route: 'scheduling' },
        { id: 'NTF-3', facilityId: 'FAC-01', type: 'task', severity: 'warning', title: 'Overdue Task: Caregiver checklist', detail: 'Priya Nair — Due yesterday.', time: 'Yesterday', read: false, route: 'tasks' },
        { id: 'NTF-4', facilityId: 'FAC-01', type: 'consent', severity: 'warning', title: 'Consent Restriction Active', detail: 'Daniel Okafor has restricted external & sensitive records.', time: '2 days ago', read: true, route: 'consent' },
        { id: 'NTF-5', facilityId: 'FAC-02', type: 'session', severity: 'info', title: 'Upcoming Clinic Session at 14:00', detail: 'Thomas Lindqvist — Upper Limb Therapy.', time: 'Today', read: false, route: 'scheduling' },
        { id: 'NTF-6', facilityId: 'FAC-IND', type: 'session', severity: 'info', title: 'Virtual Session at 16:00', detail: 'Claire Dubois — Private Practice Telehealth.', time: 'Today', read: false, route: 'telemedicine' }
      ],

      settings: {
        language: 'English (US)',
        notifSession: true,
        notifTask: true,
        notifReferral: true,
        notifCarePlan: true,
        notifMessage: true
      }
    };
  }

  return {
    TODAY,
    addDays,
    FACILITIES,
    ASSESSMENT_TEMPLATES,
    AHP_USERS,
    CARE_TEAM,
    buildInitialState
  };
})();
