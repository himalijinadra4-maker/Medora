/**
 * MEDORA DOCTOR PORTAL — CENTRALIZED APPLICATION STATE & STORE (v3)
 * Manages persistent storage, active facility, cross-module updates, clinical workflows, and audit trails.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_doctor_portal_state_v6';
  const AUTH_KEY = 'medora_doctor_auth_session';
  const SIDEBAR_KEY = 'medora_doctor_sidebar_collapsed';

  let listeners = [];

  // Default state initialization
  let state = {
    activeFacilityId: 'st-jude',
    doctor: MedoraData.doctorProfile,
    facilities: MedoraData.facilities,
    facilityData: JSON.parse(JSON.stringify(MedoraData.facilityData)),
    supportTickets: [
      {
        id: 'TKT-1082',
        subject: 'EHR DICOM viewer latency during peak hours',
        category: 'Diagnostic Orders',
        priority: 'Normal',
        status: 'In Review',
        date: '2026-11-18',
        description: 'Noticeable 4-5 second delay when loading high-resolution MRI slices.'
      }
    ],
    settings: {
      defaultFacility: 'st-jude',
      sidebarCollapsed: false,
      dateFormat: 'YYYY-MM-DD',
      timeFormat: '12h',
      notifications: {
        appointments: true,
        alerts: true,
        labs: true,
        messages: true,
        tasks: true,
        referrals: true
      },
      twoFactorEnabled: true
    },
    alertConfig: null
  };

  // Helper to construct rich default clinical care plans
  function buildDefaultCarePlans() {
    return [
      {
        id: 'CP-501',
        patientId: 'P-10294',
        patientName: 'Marcus Vance',
        mrn: 'MRN-10294',
        age: 54,
        gender: 'Male',
        condition: 'Type 2 Diabetes & Hypertension',
        title: 'Comprehensive Type 2 Diabetes & Cardio-Renal Risk Reduction',
        description: 'Longitudinal multidisciplinary chronic care plan focusing on tight glycemic control (HbA1c < 7.0%), blood pressure stabilization (< 130/80 mmHg), and early detection of microvascular renal complications.',
        startDate: '2026-01-15',
        expectedCompletionDate: '2027-01-15',
        status: 'Active',
        progress: 68,
        nextFollowUp: '2026-12-05',
        goals: [
          { id: 'G-1', goal: 'Maintain Glycated Hemoglobin (HbA1c) < 7.0%', targetOutcome: 'HbA1c ≤ 6.8% at 6-month check', targetDate: '2026-12-15', status: 'In Progress' },
          { id: 'G-2', goal: 'Blood Pressure Stabilization (< 130/80 mmHg)', targetOutcome: 'Mean home systolic BP < 128 mmHg', targetDate: '2026-11-30', status: 'Achieved' },
          { id: 'G-3', goal: 'Daily Physical Activity Target', targetOutcome: '150 mins aerobic brisk walk per week', targetDate: '2026-12-31', status: 'In Progress' },
          { id: 'G-4', goal: 'Renal Microalbuminuria Surveillance', targetOutcome: 'Spot urine albumin-to-creatinine < 30 mg/g', targetDate: '2026-10-30', status: 'Achieved' }
        ],
        treatmentPlan: {
          description: 'Comprehensive dual-agent antihyperglycemic and ACE-inhibitor protocol with bi-weekly remote biotelemetry monitoring.',
          activities: [
            'Self-monitoring blood glucose (SMBG) pre-breakfast and 2h post-dinner',
            'Cellular blood pressure cuff transmission 3x/week',
            'Quarterly comprehensive diabetic foot exam',
            'Annual dilated retinal examination'
          ],
          monitoring: 'Cellular BP Cuff & Continuous Glucose Monitor (Dexcom G7)',
          frequency: 'Bi-weekly telemonitoring review with primary care nurse',
          instructions: 'Contact clinic immediately if fasting capillary glucose exceeds 250 mg/dL on two consecutive checks or systolic BP > 160 mmHg.'
        },
        medicationPlan: [
          { name: 'Metformin HCl', dosage: '1000 mg', frequency: 'Twice daily with meals', duration: 'Ongoing / 12 Months', instructions: 'Take with morning and evening meal to reduce gastrointestinal upset.' },
          { name: 'Lisinopril', dosage: '20 mg', frequency: 'Once daily in morning', duration: 'Ongoing / 12 Months', instructions: 'Monitor for dry persistent cough or orthostatic dizziness.' },
          { name: 'Empagliflozin (Jardiance)', dosage: '10 mg', frequency: 'Once daily in morning', duration: 'Ongoing / 12 Months', instructions: 'Maintain adequate daytime hydration.' }
        ],
        dietRecommendations: {
          diet: 'Mediterranean / Low-Glycemic Index Dietary Pattern',
          restrictions: 'Sodium < 2000 mg/day, refined sugars < 25 g/day, limit saturated fats',
          instructions: 'Emphasize high soluble fiber, lean poultry, fish, and portion-controlled complex carbohydrates.'
        },
        exerciseRecommendations: {
          activity: 'Brisk Walking & Resistance Band Training',
          frequency: '5 sessions per week (aerobic) + 2 sessions (resistance)',
          duration: '30–40 minutes per session',
          instructions: 'Wear protective well-fitted diabetic walking shoes. Inspect feet pre- and post-exercise for abrasions.'
        },
        followUpPlanning: {
          frequency: 'Monthly',
          nextDate: '2026-12-05',
          type: 'In-Person Consultation',
          instructions: 'Bring glucometer download log and current home medication pill organizer to appointment.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Sarah Bennett, MD',
          nurse: 'Brenda Moore, RN',
          members: 'Brenda Moore, RN (Care Manager), Carla Gomez, MS, RD (Clinical Dietitian), Derek Thorne (RPM Specialist)',
          responsibilities: 'Dr. Bennett: Clinical oversight & pharmacotherapy titration; Brenda Moore, RN: Bi-weekly remote vitals triage; Carla Gomez: Nutritional counseling & carbohydrate tracking.'
        },
        milestones: [
          { title: 'Baseline Diagnostics & Glycemic Titration', targetDate: '2026-02-15', completed: true },
          { title: 'Mid-term Laboratory Evaluation (HbA1c & Microalbumin)', targetDate: '2026-06-30', completed: true },
          { title: 'Cardiovascular Risk Stratification & DASH Adherence', targetDate: '2026-09-15', completed: true },
          { title: 'Annual Comprehensive Care Plan Review', targetDate: '2026-12-05', completed: false }
        ],
        reviews: [
          {
            id: 'REV-101',
            date: '2026-10-15',
            reviewer: 'Dr. Sarah Bennett, MD',
            patientProgress: 'Patient demonstrated excellent compliance with Lisinopril and Metformin. Fasting glucose averaging 118 mg/dL.',
            vitals: { bp: '126/78 mmHg', hr: '72 bpm', weight: '84.2 kg', bg: '118 mg/dL', spo2: '98%' },
            adherence: 'High',
            notes: 'Blood pressure is well controlled under current regimen. Target HbA1c goal on track.',
            updatedGoals: 'Maintain exercise cadence into winter months.',
            nextReviewDate: '2026-12-05',
            protocolDecision: 'Continue Current Protocol'
          }
        ],
        progressNotes: [
          { date: '2026-10-15 14:30', author: 'Dr. Sarah Bennett, MD', note: 'Care plan milestone review conducted. Patient reports improved energy levels. Zero hypoglycemic episodes recorded in telemetry.' },
          { date: '2026-06-30 10:15', author: 'Brenda Moore, RN', note: 'Nurse check-in completed. Patient confirmed receipt of continuous glucose monitor replacement sensors.' }
        ],
        history: [
          { date: '2026-01-15', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Care plan initiated following post-discharge assessment.' },
          { date: '2026-06-30', event: 'Mid-term Review Completed', author: 'Dr. Sarah Bennett, MD', details: 'Mid-term milestone achieved (progress updated to 50%).' },
          { date: '2026-10-15', event: 'Clinical Review Completed', author: 'Dr. Sarah Bennett, MD', details: 'Progress updated to 68% based on goal achievements.' }
        ]
      },
      {
        id: 'CP-502',
        patientId: 'P-10602',
        patientName: 'Ethan Brooks',
        mrn: 'MRN-10602',
        age: 61,
        gender: 'Male',
        condition: 'Congestive Heart Failure NYHA II',
        title: 'Heart Failure Guideline-Directed Medical Therapy (GDMT)',
        description: 'Longitudinal heart failure maintenance with smart scale dry weight monitoring, sodium titration, and Entresto optimization.',
        startDate: '2026-02-10',
        expectedCompletionDate: '2027-02-10',
        status: 'Active',
        progress: 54,
        nextFollowUp: '2026-11-28',
        goals: [
          { id: 'G-21', goal: 'Daily Dry Weight Telemetry Adherence', targetOutcome: 'Zero weight gains > 3 lbs in 48 hours', targetDate: '2026-12-01', status: 'In Progress' },
          { id: 'G-22', goal: 'Dietary Sodium Restriction (< 2000 mg/day)', targetOutcome: 'Absence of peripheral pedal edema', targetDate: '2026-11-20', status: 'Achieved' },
          { id: 'G-23', goal: 'Sacubitril/Valsartan (Entresto) Titration', targetOutcome: 'Target maintenance dose 97/103 mg BID', targetDate: '2026-12-30', status: 'In Progress' }
        ],
        treatmentPlan: {
          description: 'Daily smart cellular scale weight telemetry, fluid intake charting, and weekly nurse phone check-ins.',
          activities: [
            'Morning standing dry weight check after first void',
            'Fluid intake restriction to 1.8 L/day',
            'Bipedal edema check daily'
          ],
          monitoring: 'Cellular Smart Scale & Home Blood Pressure Cuff',
          frequency: 'Weekly nurse tele-triage review',
          instructions: 'Report immediately if weight increases by 2+ lbs in 24 hours or 3+ lbs in 1 week, or upon increasing shortness of breath.'
        },
        medicationPlan: [
          { name: 'Sacubitril/Valsartan (Entresto)', dosage: '49/51 mg', frequency: 'Twice daily', duration: 'Ongoing', instructions: 'Do not take with ACE inhibitor. Maintain 36h washout if switching.' },
          { name: 'Carvedilol', dosage: '12.5 mg', frequency: 'Twice daily with meals', duration: 'Ongoing', instructions: 'Take with food to minimize postural hypotension.' },
          { name: 'Furosemide', dosage: '40 mg', frequency: 'Once daily in morning', duration: 'As needed for fluid retention', instructions: 'Take in morning to prevent nighttime nocturia.' }
        ],
        dietRecommendations: {
          diet: 'Low-Sodium Cardiac Diet',
          restrictions: 'Strict sodium < 2000 mg/day, fluid limit 1.8 L/day',
          instructions: 'Avoid processed canned foods, deli meats, and added table salt.'
        },
        exerciseRecommendations: {
          activity: 'Supervised Low-Intensity Walking',
          frequency: '4–5 days per week',
          duration: '20–25 minutes at comfortable pace',
          instructions: 'Stop immediately if dizziness, chest tightness, or excessive dyspnea occurs.'
        },
        followUpPlanning: {
          frequency: 'Every Two Weeks',
          nextDate: '2026-11-28',
          type: 'Teleconsultation',
          instructions: 'Review bi-weekly weight trend curve and potassium/creatinine lab panel.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Sarah Bennett, MD',
          nurse: 'Michael Chang, BSN, RN',
          members: 'Michael Chang, BSN, RN (Inpatient Floor 4 Lead), Derek Thorne (RPM Biotelemetry Specialist)',
          responsibilities: 'Dr. Bennett: GDMT drug titration; Michael Chang: Weekly fluid/edema check-ins; Derek Thorne: Telemetry alert surveillance.'
        },
        milestones: [
          { title: 'Baseline Echocardiogram & Biomarker Assessment', targetDate: '2026-03-01', completed: true },
          { title: 'Entresto Mid-Dose Titration', targetDate: '2026-06-15', completed: true },
          { title: 'Target Maintenance GDMT Optimization', targetDate: '2026-12-15', completed: false }
        ],
        reviews: [
          {
            id: 'REV-102',
            date: '2026-11-14',
            reviewer: 'Dr. Sarah Bennett, MD',
            patientProgress: 'Mild lower extremity edema noted; adjusted furosemide dose with prompt resolution.',
            vitals: { bp: '118/74 mmHg', hr: '68 bpm', weight: '76.4 kg', bg: '102 mg/dL', spo2: '96%' },
            adherence: 'High',
            notes: 'Patient is weighing daily without missing entries. Potassium level 4.4 mEq/L is stable.',
            updatedGoals: 'Proceed with Entresto titration to target dose next encounter.',
            nextReviewDate: '2026-11-28',
            protocolDecision: 'Continue Current Protocol'
          }
        ],
        progressNotes: [
          { date: '2026-11-14 11:20', author: 'Dr. Sarah Bennett, MD', note: 'Bi-weekly teleconsultation completed. Patient reports NYHA Class II symptoms with good functional capacity.' }
        ],
        history: [
          { date: '2026-02-10', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Heart failure pathway enrolled following cardiology consultation.' }
        ]
      },
      {
        id: 'CP-503',
        patientId: 'P-10419',
        patientName: 'David Kim',
        mrn: 'MRN-10419',
        age: 47,
        gender: 'Male',
        condition: 'Hyperlipidemia & Atherosclerosis Risk',
        title: 'Atherosclerotic CVD Prevention & Statin Optimization',
        description: 'Cardiovascular risk mitigation through high-intensity statin therapy, target LDL-C reduction (< 70 mg/dL), and dietary fat substitution.',
        startDate: '2026-03-01',
        expectedCompletionDate: '2027-03-01',
        status: 'Active',
        progress: 88,
        nextFollowUp: '2027-02-15',
        goals: [
          { id: 'G-31', goal: 'Sustain Low-Density Lipoprotein (LDL-C) < 70 mg/dL', targetOutcome: 'Current LDL-C 64 mg/dL', targetDate: '2027-02-01', status: 'Achieved' },
          { id: 'G-32', goal: 'Coronary Artery Calcium Surveillance', targetOutcome: 'Annual scan without interval plaque progression', targetDate: '2027-02-15', status: 'In Progress' },
          { id: 'G-33', goal: 'Statin Tolerance & LFT Safety Monitoring', targetOutcome: 'Normal ALT/AST and absence of myalgia', targetDate: '2026-11-15', status: 'Achieved' }
        ],
        treatmentPlan: {
          description: 'High-intensity statin therapy with Rosuvastatin 20mg and dietary fat substitution.',
          activities: [
            'Annual lipid panel and liver enzyme panel',
            'Cardiovascular risk score recalibration'
          ],
          monitoring: 'Quarterly Lipid Profile & Liver Panel',
          frequency: 'Quarterly',
          instructions: 'Take Rosuvastatin at bedtime. Report unexplained muscle soreness.'
        },
        medicationPlan: [
          { name: 'Rosuvastatin Calcium', dosage: '20 mg', frequency: 'Once daily at bedtime', duration: '12 Months', instructions: 'Take at night. Avoid grapefruit juice.' }
        ],
        dietRecommendations: {
          diet: 'Cardioprotective Low-Saturated Fat Diet',
          restrictions: 'Saturated fat < 7% total calories, dietary cholesterol < 200 mg/day',
          instructions: 'Increase soluble fiber via oats, legumes, and flaxseed.'
        },
        exerciseRecommendations: {
          activity: 'Moderate-to-Vigorous Jogging & Cycling',
          frequency: '4 sessions/week',
          duration: '40 minutes',
          instructions: 'Target 70–80% max predicted heart rate.'
        },
        followUpPlanning: {
          frequency: 'Quarterly',
          nextDate: '2027-02-15',
          type: 'In-Person Consultation',
          instructions: 'Fast for 12 hours prior to follow-up lipid draw.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Sarah Bennett, MD',
          nurse: 'Brenda Moore, RN',
          members: 'Brenda Moore, RN, Dr. Raymond Patel, PharmD',
          responsibilities: 'Dr. Bennett: Lipid target oversight; Dr. Patel: Formulary safety & drug interaction screening.'
        },
        milestones: [
          { title: 'Baseline Lipid Profile & Statin Initiation', targetDate: '2026-03-15', completed: true },
          { title: '6-Month Lipid Panel Target Verification', targetDate: '2026-09-01', completed: true },
          { title: 'Annual CAC & Risk Stratification', targetDate: '2027-02-15', completed: false }
        ],
        reviews: [
          {
            id: 'REV-103',
            date: '2026-09-02',
            reviewer: 'Dr. Sarah Bennett, MD',
            patientProgress: 'LDL-C reduced from 142 to 64 mg/dL. Patient reports zero muscle aches after switching to Rosuvastatin.',
            vitals: { bp: '122/76 mmHg', hr: '64 bpm', weight: '74.1 kg', bg: '94 mg/dL', spo2: '99%' },
            adherence: 'High',
            notes: 'Excellent therapeutic response. Target achieved ahead of schedule.',
            updatedGoals: 'Maintain lifestyle changes and current medication.',
            nextReviewDate: '2027-02-15',
            protocolDecision: 'Continue Current Protocol'
          }
        ],
        progressNotes: [
          { date: '2026-09-02 15:45', author: 'Dr. Sarah Bennett, MD', note: 'Care plan review completed. Exceptional response to Rosuvastatin 20mg.' }
        ],
        history: [
          { date: '2026-03-01', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Atherosclerotic CVD prevention care plan launched.' }
        ]
      },
      {
        id: 'CP-504',
        patientId: 'P-10601',
        patientName: 'Olivia Wilson',
        mrn: 'MRN-10601',
        age: 38,
        gender: 'Female',
        condition: 'Post-total Thyroidectomy',
        title: 'Post-Thyroidectomy Hormone Replacement & Calcium Homeostasis',
        description: 'Longitudinal endocrine surveillance following complete surgical thyroid resection, focusing on precise TSH titration and calcium balance.',
        startDate: '2026-04-10',
        expectedCompletionDate: '2027-04-10',
        status: 'Active',
        progress: 92,
        nextFollowUp: '2026-12-10',
        goals: [
          { id: 'G-41', goal: 'Euthyroid TSH Stabilization (0.5 – 2.0 mIU/L)', targetOutcome: 'Current TSH 1.4 mIU/L', targetDate: '2026-12-01', status: 'Achieved' },
          { id: 'G-42', goal: 'Serum Calcium Homeostasis & Calcitriol Weaning', targetOutcome: 'Total serum calcium > 8.8 mg/dL on elemental calcium alone', targetDate: '2026-10-15', status: 'Achieved' },
          { id: 'G-43', goal: 'Surgical Scar & Laryngeal Nerve Functional Recovery', targetOutcome: 'Normal vocal range and healing scar tissue', targetDate: '2026-12-10', status: 'Achieved' }
        ],
        treatmentPlan: {
          description: 'Levothyroxine oral replacement with quarterly thyroid function surveillance.',
          activities: [
            'Morning fasting levothyroxine intake with full glass of water',
            'TSH & Free T4 draw every 3 months'
          ],
          monitoring: 'Serum TSH & Calcium Panel',
          frequency: 'Quarterly',
          instructions: 'Wait at least 45 minutes after taking Levothyroxine before breakfast or coffee.'
        },
        medicationPlan: [
          { name: 'Levothyroxine Sodium', dosage: '75 mcg', frequency: 'Once daily in morning on empty stomach', duration: 'Ongoing', instructions: 'Take on empty stomach 60 minutes before first meal.' },
          { name: 'Calcium Carbonate + Vit D3', dosage: '500 mg / 400 IU', frequency: 'Twice daily with meals', duration: '3 Months', instructions: 'Separate from Levothyroxine by at least 4 hours.' }
        ],
        dietRecommendations: {
          diet: 'Balanced Nutrient-Dense Diet',
          restrictions: 'Avoid high-calcium supplements within 4 hours of Levothyroxine',
          instructions: 'Adequate dietary vitamin D and hydration.'
        },
        exerciseRecommendations: {
          activity: 'Pilates, Swimming & Light Resistance',
          frequency: '3–4 days/week',
          duration: '30 minutes',
          instructions: 'Gentle neck stretching exercises to prevent cervical tightness.'
        },
        followUpPlanning: {
          frequency: 'Quarterly',
          nextDate: '2026-12-10',
          type: 'In-Person Consultation',
          instructions: 'Obtain TSH blood draw 7 days before appointment.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Sarah Bennett, MD',
          nurse: 'Brenda Moore, RN',
          members: 'Brenda Moore, RN, Dr. Julian Ross (Endocrine Fellow)',
          responsibilities: 'Dr. Bennett: Thyroid dose adjustment; Nurse Brenda: Post-op symptom triage.'
        },
        milestones: [
          { title: 'Immediate Post-Op Calcium Stabilization', targetDate: '2026-04-30', completed: true },
          { title: 'First Euthyroid TSH Confirmation', targetDate: '2026-07-15', completed: true },
          { title: 'Successful Calcitriol Weaning', targetDate: '2026-10-01', completed: true },
          { title: 'Annual Thyroid Replacement Check', targetDate: '2026-12-10', completed: false }
        ],
        reviews: [
          {
            id: 'REV-104',
            date: '2026-10-02',
            reviewer: 'Dr. Sarah Bennett, MD',
            patientProgress: 'Patient successfully tapered off calcitriol with stable normal serum calcium (9.2 mg/dL). Voice quality normal.',
            vitals: { bp: '116/72 mmHg', hr: '70 bpm', weight: '62.0 kg', bg: '90 mg/dL', spo2: '99%' },
            adherence: 'High',
            notes: 'Excellent surgical recovery. TSH 1.4 mIU/L is right in target zone.',
            updatedGoals: 'Continue 75mcg Levothyroxine maintenance.',
            nextReviewDate: '2026-12-10',
            protocolDecision: 'Continue Current Protocol'
          }
        ],
        progressNotes: [
          { date: '2026-10-02 09:30', author: 'Dr. Sarah Bennett, MD', note: 'Quarterly review completed. Patient asymptomatic, scar healed cleanly.' }
        ],
        history: [
          { date: '2026-04-10', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Post-thyroidectomy endocrine care plan initiated.' }
        ]
      },
      {
        id: 'CP-505',
        patientId: 'P-10603',
        patientName: 'Charlotte Reed',
        mrn: 'MRN-10603',
        age: 66,
        gender: 'Female',
        condition: 'Chronic Kidney Disease Stage 3a',
        title: 'Renal Function Preservation & Proteinuria Reduction',
        description: 'Multidisciplinary renal preservation program targeting proteinuria reduction, strict blood pressure control, and SGLT2 inhibitor nephroprotection.',
        startDate: '2026-05-15',
        expectedCompletionDate: '2027-05-15',
        status: 'Under Review',
        progress: 45,
        nextFollowUp: '2026-12-12',
        goals: [
          { id: 'G-51', goal: 'Stabilize Estimated Glomerular Filtration Rate (eGFR > 50 mL/min)', targetOutcome: 'Maintain eGFR trajectory slope within normal variance', targetDate: '2026-12-15', status: 'In Progress' },
          { id: 'G-52', goal: 'Reduce Spot Urine Albumin-to-Creatinine Ratio (uACR)', targetOutcome: 'Target uACR reduction > 30% from baseline', targetDate: '2026-12-01', status: 'In Progress' },
          { id: 'G-53', goal: 'Blood Pressure Target (< 125/75 mmHg)', targetOutcome: 'Systolic control without hypotensive episodes', targetDate: '2026-11-25', status: 'Achieved' }
        ],
        treatmentPlan: {
          description: 'Nephroprotective pharmacotherapy with ARB and SGLT2 inhibitor; dietary phosphorus/potassium moderation.',
          activities: [
            'Bi-monthly comprehensive metabolic panel and eGFR check',
            'Quarterly spot urine ACR testing'
          ],
          monitoring: 'Serum Creatinine, Potassium & Blood Pressure',
          frequency: 'Monthly',
          instructions: 'Avoid NSAIDs (ibuprofen, naproxen). Stay hydrated during hot weather.'
        },
        medicationPlan: [
          { name: 'Losartan Potassium', dosage: '50 mg', frequency: 'Once daily in morning', duration: 'Ongoing', instructions: 'Monitor for dizziness. Avoid salt substitutes containing potassium.' },
          { name: 'Dapagliflozin (Farxiga)', dosage: '10 mg', frequency: 'Once daily', duration: 'Ongoing', instructions: 'Renal-protective indication. Ensure adequate daily fluid intake.' }
        ],
        dietRecommendations: {
          diet: 'Renal Protective Low-Protein / Low-Sodium Diet',
          restrictions: 'Dietary protein 0.8 g/kg/day, sodium < 1800 mg/day, avoid excess dietary phosphate',
          instructions: 'Consult renal dietitian regarding hidden food preservatives.'
        },
        exerciseRecommendations: {
          activity: 'Gentle Walking & Light Yoga',
          frequency: '3–4 days/week',
          duration: '25–30 minutes',
          instructions: 'Avoid strenuous dehydration-inducing exertion.'
        },
        followUpPlanning: {
          frequency: 'Monthly',
          nextDate: '2026-12-12',
          type: 'In-Person Consultation',
          instructions: 'Complete renal function blood draw 48 hours before clinic visit.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Katherine Lee, MD',
          nurse: 'Brenda Moore, RN',
          members: 'Dr. Katherine Lee, MD (Nephrology), Angela Martin, MSW (Care Coordinator)',
          responsibilities: 'Dr. Lee: Nephrology protocol titration; Dr. Bennett: Primary care integration.'
        },
        milestones: [
          { title: 'Baseline Renal Staging & Medication Safety', targetDate: '2026-06-01', completed: true },
          { title: 'Mid-Year RAAS/SGLT2i Response Review', targetDate: '2026-10-15', completed: true },
          { title: 'Annual Nephrology Re-staging', targetDate: '2027-05-15', completed: false }
        ],
        reviews: [
          {
            id: 'REV-105',
            date: '2026-10-18',
            reviewer: 'Dr. Katherine Lee, MD',
            patientProgress: 'eGFR stable at 52 mL/min/1.73m2. Urine ACR showed 22% reduction. Blood pressure 124/76 mmHg.',
            vitals: { bp: '124/76 mmHg', hr: '74 bpm', weight: '68.5 kg', bg: '108 mg/dL', spo2: '97%' },
            adherence: 'Moderate',
            notes: 'Patient had mild gastrointestinal intolerance to Farxiga initially but tolerated well with meal timing adjustments.',
            updatedGoals: 'Recheck renal profile in 6 weeks.',
            nextReviewDate: '2026-12-12',
            protocolDecision: 'Modify Goals & Treatment'
          }
        ],
        progressNotes: [
          { date: '2026-10-18 16:00', author: 'Dr. Katherine Lee, MD', note: 'Multidisciplinary renal review conducted. Protocol modified for improved GI tolerance.' }
        ],
        history: [
          { date: '2026-05-15', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Renal preservation care plan enrolled in collaboration with Nephrology.' },
          { date: '2026-10-18', event: 'Under Review Staging', author: 'Dr. Katherine Lee, MD', details: 'Status placed Under Review pending winter renal lab series.' }
        ]
      },
      {
        id: 'CP-506',
        patientId: 'P-10294',
        patientName: 'Marcus Vance',
        mrn: 'MRN-10294',
        age: 54,
        gender: 'Male',
        condition: 'Post-Operative Meniscus Rehabilitation',
        title: 'Knee Arthroscopy Physical Rehabilitation & Mobility Recovery',
        description: 'Post-operative orthopedic rehabilitation targeting quadriceps strength restoration, unassisted ambulation, and full range of motion.',
        startDate: '2026-06-01',
        expectedCompletionDate: '2026-09-20',
        status: 'Completed',
        progress: 100,
        nextFollowUp: 'Discharged',
        closureReason: 'Treatment Completed',
        closureNotes: 'Patient successfully concluded 12-week structured outpatient and home physical therapy protocol. Quadriceps strength restored to 95% of contralateral limb, full active extension/flexion achieved, and patient cleared for unrestricted daily physical activities.',
        closureDate: '2026-09-20',
        goalAchievementSummary: 'All 3 functional mobility and strength rehabilitation targets fully achieved.',
        goals: [
          { id: 'G-61', goal: 'Active Knee Extension and Flexion > 125°', targetOutcome: 'Full active extension (0°) and flexion 130° achieved', targetDate: '2026-08-15', status: 'Achieved' },
          { id: 'G-62', goal: 'Independent Unassisted Ambulation & Stair Climbing', targetOutcome: 'Normal gait pattern without antalgic limp', targetDate: '2026-08-30', status: 'Achieved' },
          { id: 'G-63', goal: 'Quadriceps Isometric Strength Restoration', targetOutcome: 'Symmetric limb strength > 90%', targetDate: '2026-09-15', status: 'Achieved' }
        ],
        treatmentPlan: {
          description: '12-week supervised physical rehabilitation and home kinetic chain exercise program.',
          activities: [
            'Outpatient PT twice weekly for 8 weeks',
            'Daily home range-of-motion and cryotherapy'
          ],
          monitoring: 'Goniometric ROM & Knee Outcome Score',
          frequency: 'Concluded',
          instructions: 'Maintain lifelong lower-extremity flexibility and low-impact conditioning.'
        },
        medicationPlan: [
          { name: 'Acetaminophen', dosage: '500 mg', frequency: 'As needed for post-exercise soreness', duration: 'Concluded', instructions: 'Do not exceed 3000 mg in 24 hours.' }
        ],
        dietRecommendations: {
          diet: 'Anti-Inflammatory Nutritional Support',
          restrictions: 'None',
          instructions: 'Adequate hydration and protein intake during tissue repair.'
        },
        exerciseRecommendations: {
          activity: 'Stationary Cycling & Quadriceps Sets',
          frequency: 'Home maintenance',
          duration: '20 minutes',
          instructions: 'Avoid high-impact jumping or deep rotational squatting.'
        },
        followUpPlanning: {
          frequency: 'None',
          nextDate: 'Discharged',
          type: 'In-Person Consultation',
          instructions: 'Care plan completed. Return as needed if joint effusion occurs.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Sarah Bennett, MD',
          nurse: 'Brenda Moore, RN',
          members: 'Dr. Jonathan Miller, DPT (Lead Physical Therapist), Brenda Moore, RN',
          responsibilities: 'Dr. Miller: Physical rehabilitation progression; Dr. Bennett: Clearance & discharge.'
        },
        milestones: [
          { title: 'Phase 1: Acute Protection & Effusion Resolution', targetDate: '2026-06-20', completed: true },
          { title: 'Phase 2: Progressive Weight-Bearing & ROM', targetDate: '2026-07-30', completed: true },
          { title: 'Phase 3: Functional Clearance & Discharge', targetDate: '2026-09-20', completed: true }
        ],
        reviews: [
          {
            id: 'REV-106',
            date: '2026-09-20',
            reviewer: 'Dr. Sarah Bennett, MD',
            patientProgress: 'Discharge functional testing passed with 100% target criteria.',
            vitals: { bp: '124/78 mmHg', hr: '72 bpm', weight: '84.0 kg', bg: '112 mg/dL', spo2: '98%' },
            adherence: 'High',
            notes: 'Excellent rehabilitation trajectory. Patient discharged from physical therapy protocol.',
            updatedGoals: 'Continue independent maintenance routine.',
            nextReviewDate: 'Discharged',
            protocolDecision: 'Continue Current Protocol'
          }
        ],
        progressNotes: [
          { date: '2026-09-20 11:00', author: 'Dr. Sarah Bennett, MD', note: 'Formal care plan closure completed. Patient achieved all clinical rehabilitation goals.' }
        ],
        history: [
          { date: '2026-06-01', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Post-op knee arthroscopy rehabilitation plan created.' },
          { date: '2026-09-20', event: 'Care Plan Completed', author: 'Dr. Sarah Bennett, MD', details: 'Plan marked as Completed. Reason: Treatment Completed.' }
        ]
      },
      {
        id: 'CP-507',
        patientId: 'P-10419',
        patientName: 'David Kim',
        mrn: 'MRN-10419',
        age: 47,
        gender: 'Male',
        condition: 'Mild Bronchitis with Reactive Airway',
        title: 'Acute Respiratory Exacerbation Management',
        description: 'Short-course respiratory management protocol for acute bronchial hyperreactivity following upper respiratory infection.',
        startDate: '2026-07-10',
        expectedCompletionDate: '2026-08-14',
        status: 'Closed',
        progress: 100,
        nextFollowUp: 'Discharged',
        closureReason: 'Goals Achieved',
        closureNotes: 'Patient achieved complete clinical resolution of reactive airway coughing and nocturnal wheezing. Spirometry confirmed normal FEV1/FVC ratio. Inhaled corticosteroid discontinued per protocol.',
        closureDate: '2026-08-14',
        goalAchievementSummary: 'Respiratory symptoms resolved, normal peak expiratory flow confirmed.',
        goals: [
          { id: 'G-71', goal: 'Resolution of Nocturnal Bronchospasm & Cough', targetOutcome: 'Zero nighttime awakenings due to cough', targetDate: '2026-07-28', status: 'Achieved' },
          { id: 'G-72', goal: 'Normalization of Peak Expiratory Flow (> 90% predicted)', targetOutcome: 'Measured peak flow 520 L/min', targetDate: '2026-08-10', status: 'Achieved' }
        ],
        treatmentPlan: {
          description: 'Short-course inhaled bronchodilator and anti-inflammatory respiratory therapy.',
          activities: [
            'Twice daily peak flow meter tracking',
            'Avoidance of environmental aeroallergens'
          ],
          monitoring: 'Home Peak Flow Meter',
          frequency: 'Concluded',
          instructions: 'Return for pulmonary evaluation if wheezing recurs.'
        },
        medicationPlan: [
          { name: 'Albuterol HFA Inhaler', dosage: '90 mcg/actuation', frequency: '1-2 puffs every 4-6h PRN', duration: 'Concluded', instructions: 'Use with spacer. Rinse mouth after use.' }
        ],
        dietRecommendations: {
          diet: 'Standard Balanced Diet',
          restrictions: 'None',
          instructions: 'Adequate hydration to thin secretions.'
        },
        exerciseRecommendations: {
          activity: 'Normal Aerobic Conditioning',
          frequency: 'Resumed',
          duration: '30 minutes',
          instructions: 'Pre-warmup prior to cold weather running.'
        },
        followUpPlanning: {
          frequency: 'None',
          nextDate: 'Discharged',
          type: 'In-Person Consultation',
          instructions: 'Discharged from active care pathway.'
        },
        careTeam: {
          doctor: 'Dr. Sarah Bennett, MD',
          owner: 'Dr. Sarah Bennett, MD',
          nurse: 'Brenda Moore, RN',
          members: 'Brenda Moore, RN',
          responsibilities: 'Dr. Bennett: Clinical oversight; Brenda Moore: Peak flow logging review.'
        },
        milestones: [
          { title: 'Acute Symptom Control', targetDate: '2026-07-25', completed: true },
          { title: 'Peak Flow Normalization & Wean', targetDate: '2026-08-14', completed: true }
        ],
        reviews: [
          {
            id: 'REV-107',
            date: '2026-08-14',
            reviewer: 'Dr. Sarah Bennett, MD',
            patientProgress: 'Lungs clear to auscultation bilaterally. Peak flow 520 L/min.',
            vitals: { bp: '120/76 mmHg', hr: '68 bpm', weight: '74.0 kg', bg: '92 mg/dL', spo2: '99%' },
            adherence: 'High',
            notes: 'Bronchial reactivity completely resolved. Discharge approved.',
            updatedGoals: 'Concluded.',
            nextReviewDate: 'Discharged',
            protocolDecision: 'Continue Current Protocol'
          }
        ],
        progressNotes: [
          { date: '2026-08-14 10:30', author: 'Dr. Sarah Bennett, MD', note: 'Care plan closed following confirmed symptom resolution.' }
        ],
        history: [
          { date: '2026-07-10', event: 'Plan Formulated', author: 'Dr. Sarah Bennett, MD', details: 'Acute respiratory care pathway initiated.' },
          { date: '2026-08-14', event: 'Care Plan Closed', author: 'Dr. Sarah Bennett, MD', details: 'Care plan marked as Closed. Reason: Goals Achieved.' }
        ]
      }
    ];
  }

  // Default Telemedicine Dataset for Facility Patients
  function buildDefaultTelemedicine() {
    return [
      {
        id: 'TEL-801',
        patientId: 'P-10419',
        patientName: 'David Kim',
        mrn: 'MRN-391048',
        time: '11:30 AM',
        date: '2026-11-20',
        reason: 'Statin Tolerability & Lipid Panel Review',
        waitingStatus: 'Patient Ready in Waiting Room (Connected 6 min ago)',
        status: 'Waiting Room',
        duration: 'Scheduled 20 min'
      },
      {
        id: 'TEL-802',
        patientId: 'P-10603',
        patientName: 'Charlotte Reed',
        mrn: 'MRN-10603',
        time: '01:15 PM',
        date: '2026-11-20',
        reason: 'Nephrology Follow-up & Albuminuria Surveillance',
        waitingStatus: 'Scheduled (Patient Checked-in)',
        status: 'Scheduled',
        duration: 'Scheduled 25 min'
      },
      {
        id: 'TEL-803',
        patientId: 'P-10601',
        patientName: 'Olivia Wilson',
        mrn: 'MRN-10601',
        time: '02:00 PM',
        date: '2026-11-20',
        reason: 'Post-Thyroidectomy Hormone Titration & BP Check',
        waitingStatus: 'Scheduled Virtual Room',
        status: 'Scheduled',
        duration: 'Scheduled 20 min'
      },
      {
        id: 'TEL-804',
        patientId: 'P-10294',
        patientName: 'Marcus Vance',
        mrn: 'MRN-10294',
        time: '03:15 PM',
        date: '2026-11-20',
        reason: 'Type 2 Diabetes Glycemic Review & Remote BP Monitoring',
        waitingStatus: 'Patient In Waiting Room',
        status: 'Waiting Room',
        duration: 'Scheduled 30 min'
      },
      {
        id: 'TEL-805',
        patientId: 'P-10602',
        patientName: 'Ethan Brooks',
        mrn: 'MRN-10602',
        time: '04:00 PM',
        date: '2026-11-20',
        reason: 'Congestive Heart Failure Tele-Triage & Fluid Titration',
        waitingStatus: 'Scheduled Virtual Room',
        status: 'Scheduled',
        duration: 'Scheduled 20 min'
      }
    ];
  }

  // Helper to ensure all required arrays exist on each facility
  function ensureFacilityCollections(fac) {
    if (!fac.patients) fac.patients = [];
    if (!fac.appointments) fac.appointments = [];
    if (!fac.consultations) fac.consultations = [];
    if (!fac.prescriptions) fac.prescriptions = [];
    if (!fac.labOrders) fac.labOrders = [];
    if (!fac.imagingReports) fac.imagingReports = [];
    if (!fac.carePlans || fac.carePlans.length === 0 || !fac.carePlans[0].treatmentPlan) {
      fac.carePlans = buildDefaultCarePlans();
    }
    if (!fac.tasks) fac.tasks = [];
    if (!fac.referrals) fac.referrals = [];
    if (!fac.telemedicine || fac.telemedicine.length === 0) {
      fac.telemedicine = buildDefaultTelemedicine();
    }
    if (!fac.remoteMonitoring) fac.remoteMonitoring = [];
    if (!fac.messages) fac.messages = [];
    if (!fac.alerts) fac.alerts = [];
    if (!fac.activities) fac.activities = [];

    // Ensure New Enhanced Collections
    if (!fac.prescriptionRequests || fac.prescriptionRequests.length === 0) {
      fac.prescriptionRequests = [
        {
          id: 'RX-REQ-101',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-849201',
          requestedMedication: 'Metformin HCl 1000 mg Oral Tablet',
          prescriptionType: 'Refill Renewal',
          requestDate: '2026-11-20',
          reason: 'Quarterly chronic diabetic refill renewal. Patient reports continued adherence without side effects.',
          status: 'Pending Review',
          declineReason: ''
        },
        {
          id: 'RX-REQ-102',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-910284',
          requestedMedication: 'Furosemide 40 mg Oral Tablet',
          prescriptionType: 'Dosage Titration',
          requestDate: '2026-11-19',
          reason: 'Temporary titration for fluid management following 3-lb acute weight gain telemetry alert.',
          status: 'Pending Review',
          declineReason: ''
        },
        {
          id: 'RX-REQ-103',
          patientId: 'P-10419',
          patientName: 'David Kim',
          mrn: 'MRN-391048',
          requestedMedication: 'Rosuvastatin Calcium 20 mg Oral Tablet',
          prescriptionType: 'New Therapy',
          requestDate: '2026-11-18',
          reason: 'Transition from Atorvastatin due to mild myalgia symptoms reported during telemedicine encounter.',
          status: 'Approved',
          declineReason: ''
        },
        {
          id: 'RX-REQ-104',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          mrn: 'MRN-728103',
          requestedMedication: 'Levothyroxine Sodium 75 mcg Oral Tablet',
          prescriptionType: 'Refill Renewal',
          requestDate: '2026-11-17',
          reason: 'Routine thyroid replacement maintenance refill.',
          status: 'Pending Review',
          declineReason: ''
        }
      ];
    }

    if (!fac.carePrograms || fac.carePrograms.length === 0 || !fac.carePrograms[0].enrolledPatientsData) {
      fac.carePrograms = [
        {
          id: 'CP-PROG-01',
          name: 'Comprehensive Type 2 Diabetes Surveillance & Glycemic Optimization',
          condition: 'Type 2 Diabetes Mellitus',
          duration: '12 Months',
          owner: 'Dr. Sarah Bennett, MD',
          clinicalLead: 'Dr. Sarah Bennett, MD',
          description: 'Multidisciplinary outpatient program focusing on tight glycemic control, diabetic foot surveillance, and microvascular risk mitigation.',
          enrolledCount: 24,
          onTrackCount: 19,
          needsReviewCount: 5,
          nextReviewDate: '2026-12-15',
          status: 'Active',
          enrolledPatientsData: [
            { patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', condition: 'Type 2 Diabetes & HTN', progress: 68, status: 'On Track', nextReviewDate: '2026-12-05' },
            { patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', condition: 'Type 2 Diabetes & CHF', progress: 54, status: 'Needs Review', nextReviewDate: '2026-11-28' },
            { patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', condition: 'Type 2 Diabetes & Dyslipidemia', progress: 88, status: 'On Track', nextReviewDate: '2027-02-15' },
            { patientId: 'P-10601', patientName: 'Olivia Wilson', mrn: 'MRN-10601', condition: 'Type 2 Diabetes', progress: 92, status: 'On Track', nextReviewDate: '2026-12-10' },
            { patientId: 'P-10603', patientName: 'Charlotte Reed', mrn: 'MRN-10603', condition: 'Diabetic Nephropathy Risk', progress: 45, status: 'Needs Review', nextReviewDate: '2026-12-12' }
          ],
          timeline: [
            { phase: 'Phase 1: Baseline Assessment & Intake', timeframe: 'Month 1', status: 'Completed', details: 'Comprehensive HbA1c baseline, microalbuminuria screen, diabetic retinopathy referral, and medication reconciliation.' },
            { phase: 'Phase 2: Glycemic Titration & Remote Monitoring', timeframe: 'Months 2–4', status: 'Completed', details: 'Continuous glucose monitor deployment, bi-weekly nurse telemetry review, and Metformin/SGLT2i dose optimization.' },
            { phase: 'Phase 3: Nutrition, Lifestyle & Complication Prevention', timeframe: 'Months 5–8', status: 'In Progress', details: 'Certified diabetes educator counseling, dietary sodium reduction, and comprehensive podiatric surveillance.' },
            { phase: 'Phase 4: Maintenance & Annual Comprehensive Review', timeframe: 'Months 9–12', status: 'Upcoming', details: 'Long-term glycemic stabilization, annual microvascular panel, and transition to maintenance self-management.' }
          ],
          outcomes: {
            totalEnrolled: 24,
            meetingGoals: 19,
            requiringReview: 5,
            goalAchievementRate: 79,
            clinicalNotes: 'Cohort demonstrates a mean HbA1c reduction of 1.2% over 6 months of active surveillance. 92% of enrolled patients completed annual retinal screening and 88% remain compliant with dual-agent antihyperglycemic therapy without severe hypoglycemia.'
          }
        },
        {
          id: 'CP-PROG-02',
          name: 'Post-Infarction Cardiac Rehabilitation & Telemetry Surveillance',
          condition: 'Coronary Artery Disease / Post-ACS',
          duration: '6 Months',
          owner: 'Dr. Gregory House, MD',
          clinicalLead: 'Dr. Gregory House, MD',
          description: 'Structured cardiovascular physical therapy, remote ECG/BP monitoring, and lipid management following acute ischemic events.',
          enrolledCount: 16,
          onTrackCount: 14,
          needsReviewCount: 2,
          nextReviewDate: '2026-12-08',
          status: 'Active',
          enrolledPatientsData: [
            { patientId: 'P-10602', patientName: 'Ethan Brooks', mrn: 'MRN-10602', condition: 'CHF & Post-Infarction CAD', progress: 54, status: 'Needs Review', nextReviewDate: '2026-11-28' },
            { patientId: 'P-10419', patientName: 'David Kim', mrn: 'MRN-10419', condition: 'Atherosclerotic CAD Risk', progress: 88, status: 'On Track', nextReviewDate: '2027-02-15' }
          ],
          timeline: [
            { phase: 'Phase 1: Hospital Discharge & Early Ambulation', timeframe: 'Weeks 1–2', status: 'Completed', details: 'Low-intensity monitored telemetry walking and dual antiplatelet therapy compliance review.' },
            { phase: 'Phase 2: Supervised Cardiac Physical Therapy', timeframe: 'Months 1–3', status: 'Completed', details: 'Bi-weekly outpatient aerobic conditioning, telemetry ECG logging, and Statin titration to LDL-C < 55 mg/dL.' },
            { phase: 'Phase 3: Home Aerobic Protocol & Risk Factor Modification', timeframe: 'Months 4–6', status: 'In Progress', details: 'Home exercise maintenance, psychosocial stress evaluation, and long-term beta-blocker tolerance review.' }
          ],
          outcomes: {
            totalEnrolled: 16,
            meetingGoals: 14,
            requiringReview: 2,
            goalAchievementRate: 88,
            clinicalNotes: 'Zero 30-day cardiovascular readmissions recorded across active cohort; 88% of patients have achieved target systolic BP < 130 mmHg.'
          }
        },
        {
          id: 'CP-PROG-03',
          name: 'Stage 2 Hypertension BP Reduction & DASH Protocol',
          condition: 'Essential Hypertension (Stage 2)',
          duration: '6 Months',
          owner: 'Dr. Sarah Bennett, MD',
          clinicalLead: 'Dr. Sarah Bennett, MD',
          description: 'Intensive cellular blood pressure telemonitoring with automated physician notification and dietary sodium restriction.',
          enrolledCount: 31,
          onTrackCount: 26,
          needsReviewCount: 5,
          nextReviewDate: '2026-12-20',
          status: 'Active',
          enrolledPatientsData: [
            { patientId: 'P-10294', patientName: 'Marcus Vance', mrn: 'MRN-10294', condition: 'Stage 2 Hypertension', progress: 68, status: 'On Track', nextReviewDate: '2026-12-05' },
            { patientId: 'P-10601', patientName: 'Olivia Wilson', mrn: 'MRN-10601', condition: 'Hypertension & Thyroidectomy', progress: 92, status: 'On Track', nextReviewDate: '2026-12-10' }
          ],
          timeline: [
            { phase: 'Phase 1: Baseline Telemetry & Dual Drug Titration', timeframe: 'Month 1', status: 'Completed', details: 'Twice-daily home BP logging using cellular cuff and combination ARB/CCB initiation.' },
            { phase: 'Phase 2: DASH Dietary Intervention & Sodium Restriction', timeframe: 'Months 2–3', status: 'Completed', details: 'Registered dietitian consults targeting dietary sodium < 1,500 mg/day and 24-hour BP validation.' },
            { phase: 'Phase 3: Long-term BP Stabilization & Organ Protection', timeframe: 'Months 4–6', status: 'In Progress', details: 'Maintenance surveillance, eGFR and electrolyte checks, and quarterly clinical review.' }
          ],
          outcomes: {
            totalEnrolled: 31,
            meetingGoals: 26,
            requiringReview: 5,
            goalAchievementRate: 84,
            clinicalNotes: 'Cohort average systolic blood pressure decreased from 152/94 mmHg at intake to 127/81 mmHg at Month 4.'
          }
        },
        {
          id: 'CP-PROG-04',
          name: 'Chronic Kidney Disease Nephroprotection Pathway',
          condition: 'Chronic Kidney Disease (Stages 2–3)',
          duration: '12 Months',
          owner: 'Dr. Katherine Lee, MD',
          clinicalLead: 'Dr. Katherine Lee, MD',
          description: 'Multidisciplinary renal preservation program targeting proteinuria reduction, strict blood pressure control, and SGLT2 inhibitor nephroprotection.',
          enrolledCount: 12,
          onTrackCount: 9,
          needsReviewCount: 3,
          nextReviewDate: '2026-12-28',
          status: 'Under Review',
          enrolledPatientsData: [
            { patientId: 'P-10603', patientName: 'Charlotte Reed', mrn: 'MRN-10603', condition: 'CKD Stage 3a', progress: 45, status: 'Needs Review', nextReviewDate: '2026-12-12' }
          ],
          timeline: [
            { phase: 'Phase 1: Baseline eGFR & Albuminuria Quantitation', timeframe: 'Month 1', status: 'Completed', details: 'Spot urine albumin-to-creatinine ratio (uACR) and renal ultrasound.' },
            { phase: 'Phase 2: RAAS & SGLT2i Optimization', timeframe: 'Months 2–5', status: 'Completed', details: 'Serum potassium and creatinine monitoring 2 weeks post-titration.' },
            { phase: 'Phase 3: Dietary Protein & Phosphorus Management', timeframe: 'Months 6–9', status: 'In Progress', details: 'Renal nutrition therapy and cardiovascular risk factor mitigation.' },
            { phase: 'Phase 4: Annual Renal Function Evaluation', timeframe: 'Months 10–12', status: 'Upcoming', details: 'Trajectory assessment of eGFR decline slope and specialty nephrology review.' }
          ],
          outcomes: {
            totalEnrolled: 12,
            meetingGoals: 9,
            requiringReview: 3,
            goalAchievementRate: 75,
            clinicalNotes: 'Urine albumin-to-creatinine ratio reduced by an average of 34% across compliant patients with stable eGFR.'
          }
        }
      ];
    }

    if (!fac.followUps || fac.followUps.length === 0) {
      fac.followUps = [
        {
          id: 'FLP-201',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-849201',
          followUpDate: '2026-12-05',
          followUpTime: '10:00 AM',
          reason: 'Review HbA1c & Metformin Tolerability',
          type: 'In-Person Consultation',
          condition: 'Stable',
          previousVitals: 'BP 138/86 mmHg, BG 142 mg/dL',
          currentVitals: 'BP 132/82 mmHg, BG 128 mg/dL',
          followUpNotes: 'Patient adheres well to Lisinopril and Metformin. Regular 30 min daily walking.',
          treatmentResponse: 'Adequate glycemic and blood pressure response.',
          carePlanReview: 'Diabetes Care Plan v2 on track.',
          medicationReview: 'Continue current dosages without changes.',
          nextFollowUpDate: '2027-03-05',
          status: 'Scheduled'
        },
        {
          id: 'FLP-202',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-910284',
          followUpDate: '2026-11-25',
          followUpTime: '02:30 PM',
          reason: 'Post-Decompensation Diuretic Titration Check',
          type: 'In-Person Consultation',
          condition: 'Guarded',
          previousVitals: 'BP 112/68 mmHg, HR 88 bpm',
          currentVitals: 'BP 118/72 mmHg, HR 78 bpm',
          followUpNotes: 'Check electrolyte surveillance following Furosemide titration and NT-proBNP elevation.',
          treatmentResponse: 'Partial fluid offload observed. Weight decreased by 1.8 lbs.',
          carePlanReview: 'CHF Pathway undergoing specialist review.',
          medicationReview: 'Furosemide 40mg daily with potassium chloride supplement.',
          nextFollowUpDate: '2026-12-15',
          status: 'Scheduled'
        },
        {
          id: 'FLP-203',
          patientId: 'P-10419',
          patientName: 'David Kim',
          mrn: 'MRN-391048',
          followUpDate: '2026-12-12',
          followUpTime: '11:30 AM',
          reason: 'Statin Tolerability & Lipid Profile Recheck',
          type: 'Video Teleconsultation',
          condition: 'Stable',
          previousVitals: 'BP 128/82 mmHg, HR 72 bpm',
          currentVitals: 'BP 124/80 mmHg, HR 70 bpm',
          followUpNotes: 'Assessing patient tolerance after switching to Rosuvastatin 20mg.',
          treatmentResponse: 'No recurring myalgias reported.',
          carePlanReview: 'Preventive Lipid Optimization on track.',
          medicationReview: 'Maintain Rosuvastatin 20mg daily.',
          nextFollowUpDate: '2027-02-15',
          status: 'Scheduled'
        }
      ];
    }

    if (!fac.consentRecords || fac.consentRecords.length === 0) {
      fac.consentRecords = [
        {
          id: 'CNS-701',
          patientName: 'Marcus Vance',
          patientId: 'P-10294',
          mrn: 'MRN-10294',
          consentType: 'Clinical Care Data Sharing',
          requestedCategory: 'Demographics, Medications, Laboratory Reports, Diagnoses, Clinical Notes',
          requestedBy: 'Dr. Sarah Bennett',
          requestDate: '2026-01-15',
          consentStatus: 'Approved'
        },
        {
          id: 'CNS-702',
          patientName: 'Ethan Brooks',
          patientId: 'P-10602',
          mrn: 'MRN-10602',
          consentType: 'Cardiology Specialty Exchange',
          requestedCategory: 'Demographics, Clinical Notes, Medications, Telemetry',
          requestedBy: 'Dr. Sarah Bennett',
          requestDate: '2026-02-10',
          consentStatus: 'Approved'
        },
        {
          id: 'CNS-703',
          patientName: 'David Kim',
          patientId: 'P-10419',
          mrn: 'MRN-10419',
          consentType: 'Telehealth & Preventive Care',
          requestedCategory: 'Demographics, Medications, Diagnoses, Treatment Plans',
          requestedBy: 'Dr. Sarah Bennett',
          requestDate: '2026-03-01',
          consentStatus: 'Approved'
        },
        {
          id: 'CNS-704',
          patientName: 'Charlotte Reed',
          patientId: 'P-10603',
          mrn: 'MRN-10603',
          consentType: 'Pediatric / Adolescent Health Access',
          requestedCategory: 'Demographics, Immunizations, Pediatric Clinical Notes',
          requestedBy: 'Dr. Sarah Bennett',
          requestDate: '2026-11-12',
          consentStatus: 'Pending'
        }
      ];
    }

    if (!fac.additionalAccessRequests || fac.additionalAccessRequests.length === 0) {
      fac.additionalAccessRequests = [
        {
          id: 'REQ-ACC-801',
          patientName: 'Ethan Brooks',
          patientId: 'P-10602',
          mrn: 'MRN-10602',
          category: 'Billing',
          reason: 'Reconciliation of inpatient cardiac telemetry charges for multidisciplinary care coordination assistance.',
          requestedBy: 'Dr. Sarah Bennett',
          requestDate: '2026-11-19',
          accessDuration: '30 Days',
          status: 'Pending'
        },
        {
          id: 'REQ-ACC-802',
          patientName: 'Marcus Vance',
          patientId: 'P-10294',
          mrn: 'MRN-10294',
          category: 'Billing',
          reason: 'Audit of historical pathology testing billing prior to commercial insurer prior-authorization submission.',
          requestedBy: 'Dr. Sarah Bennett',
          requestDate: '2026-11-15',
          accessDuration: '60 Days',
          status: 'Rejected',
          responseDate: '2026-11-16',
          responseNote: 'Patient opted out of institutional financial disclosure.'
        }
      ];
    }

    if (!fac.consentRequests || fac.consentRequests.length === 0) {
      fac.consentRequests = [
        {
          id: 'CSR-501',
          requestDate: '2026-11-28 08:30 AM',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10603',
          consultationType: 'Teleconsultation',
          consentType: 'Teleconsultation Consent',
          requestedDataAccess: 'Audio/Video Telemetry, Real-time Vitals & Remote Charting',
          categories: ['Demographics', 'Medications', 'Clinical Notes', 'Treatment Plans'],
          consentStatus: 'Pending',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: 'Single Encounter (Scheduled 2026-11-28)',
          reason: 'Required electronic consent authorization prior to initiating real-time teleconsultation streaming and vital telemetry.',
          history: [
            { time: '2026-11-28 08:30 AM', event: 'Request Dispatched', note: 'Pre-teleconsultation digital consent link transmitted via SMS & Patient Portal.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Approved',
            imagingReports: 'Pending',
            clinicalNotes: 'Approved',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Restricted'
          }
        },
        {
          id: 'CSR-502',
          requestDate: '2026-11-27 02:15 PM',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-10602',
          consultationType: 'In-Person Consultation',
          consentType: 'Additional Data Access',
          requestedDataAccess: 'Billing & Commercial Claims Records, Historical Inpatient Telemetry',
          categories: ['Billing', 'Treatment Plans'],
          consentStatus: 'Restricted',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: '30 Days (Awaiting Patient Authorization)',
          reason: 'Reconciliation of inpatient cardiac telemetry charges for multidisciplinary care coordination assistance.',
          notes: 'Patient authorized clinical care disclosures but withheld commercial billing disclosures pending financial counselor review.',
          history: [
            { time: '2026-11-27 02:15 PM', event: 'Request Submitted', note: 'Requested by Dr. Sarah Bennett for inpatient HF charges reconciliation.' },
            { time: '2026-11-27 03:00 PM', event: 'Patient Partial Release', note: 'Patient approved clinical data, marked billing disclosures Restricted.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Approved',
            imagingReports: 'Approved',
            clinicalNotes: 'Approved',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Restricted'
          }
        },
        {
          id: 'CSR-503',
          requestDate: '2026-11-26 10:45 AM',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          consultationType: 'In-Person Consultation',
          consentType: 'Laboratory Report Access',
          requestedDataAccess: 'External Reference Lab Historical Panels (Quest/LabCorp HIE)',
          categories: ['Laboratory Reports'],
          consentStatus: 'Rejected',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: 'N/A (Declined)',
          reason: 'External diagnostic lab integration for longitudinal glycemic and lipid telemetry analysis.',
          rejectionReason: 'Patient preferred in-house St. Jude venipuncture rather than granting external private diagnostic laboratory electronic consent.',
          responseDate: '2026-11-26 01:20 PM',
          history: [
            { time: '2026-11-26 10:45 AM', event: 'External Lab Consent Sent', note: 'Request submitted for HIE external laboratory aggregation.' },
            { time: '2026-11-26 01:20 PM', event: 'Patient Declined', note: 'Electronic authorization declined by Marcus Vance via Patient Portal.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Rejected',
            imagingReports: 'Approved',
            clinicalNotes: 'Approved',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Restricted'
          }
        },
        {
          id: 'CSR-504',
          requestDate: '2026-11-28 07:15 AM',
          patientId: 'P-10419',
          patientName: 'David Kim',
          mrn: 'MRN-10419',
          consultationType: 'Teleconsultation',
          consentType: 'Medical Record Access',
          requestedDataAccess: 'Complete Longitudinal Medical Records & Outside Statin History',
          categories: ['Demographics', 'Clinical Notes', 'Laboratory Reports'],
          consentStatus: 'Pending',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: '1 Year (Annual Follow-up)',
          reason: 'Pre-telehealth record release request dispatched for afternoon lipid panel follow-up.',
          history: [
            { time: '2026-11-28 07:15 AM', event: 'Request Generated', note: 'Dispatched in anticipation of 02:00 PM video follow-up encounter.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Pending',
            imagingReports: 'Approved',
            clinicalNotes: 'Pending',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Approved'
          }
        },
        {
          id: 'CSR-505',
          requestDate: '2026-11-27 11:30 AM',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          mrn: 'MRN-10601',
          consultationType: 'In-Person Consultation',
          consentType: 'Treatment Consent',
          requestedDataAccess: 'Post-Surgical Thyroid Protocol & Specialized Hormone Titration Plan',
          categories: ['Treatment Plans', 'Medications', 'Clinical Notes'],
          consentStatus: 'Approved',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: '1 Year (Expires 2027-11-27)',
          reason: 'Clinical care pathway consent for post-thyroidectomy endocrine management.',
          history: [
            { time: '2026-11-27 11:30 AM', event: 'Consent Presented', note: 'Endocrine treatment plan shared via tablet at clinical intake.' },
            { time: '2026-11-27 11:35 AM', event: 'Electronically Signed', note: 'Patient digital authorization verified via biometric signature.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Approved',
            imagingReports: 'Approved',
            clinicalNotes: 'Approved',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Approved'
          }
        },
        {
          id: 'CSR-506',
          requestDate: '2026-11-25 04:00 PM',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10603',
          consultationType: 'In-Person Consultation',
          consentType: 'Imaging Report Access',
          requestedDataAccess: 'External Rheumatology Hand & Wrist PACS Radiographic Studies',
          categories: ['Imaging Reports'],
          consentStatus: 'Pending',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: '6 Months',
          reason: 'Access requested to view regional medical center radiographic studies for rheumatoid arthritis surveillance.',
          history: [
            { time: '2026-11-25 04:00 PM', event: 'Request Transmitted', note: 'Requisition sent to regional imaging network for record linkage.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Approved',
            imagingReports: 'Pending',
            clinicalNotes: 'Approved',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Restricted'
          }
        },
        {
          id: 'CSR-507',
          requestDate: '2026-11-28 09:00 AM',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-10602',
          consultationType: 'Teleconsultation',
          consentType: 'Clinical Notes Access',
          requestedDataAccess: 'Multidisciplinary Inpatient Progress Notes & Care Transition Plan',
          categories: ['Clinical Notes'],
          consentStatus: 'Pending',
          requestedBy: 'Dr. Sarah Bennett, MD',
          validity: '90 Days',
          reason: 'Comprehensive chart review for heart failure outpatient transitional care coordination.',
          history: [
            { time: '2026-11-28 09:00 AM', event: 'Request Dispatched', note: 'Electronic authorization ping dispatched for upcoming transitional review.' }
          ],
          permissions: {
            demographics: 'Approved',
            medications: 'Approved',
            laboratoryReports: 'Approved',
            imagingReports: 'Approved',
            clinicalNotes: 'Pending',
            diagnoses: 'Approved',
            treatmentPlans: 'Approved',
            billing: 'Restricted'
          }
        }
      ];
    }

    if (!fac.escalations || fac.escalations.length === 0) {
      fac.escalations = [
        {
          id: 'ESC-901',
          patientName: 'Ethan Brooks',
          patientId: 'P-10602',
          mrn: 'MRN-910284',
          relatedRecord: 'Critical Laboratory Flag (NT-proBNP 1,840 pg/mL)',
          escalationType: 'Critical Laboratory Result',
          reason: 'Significant cardiac neurohormonal elevation in patient with congestive heart failure. Correlates with recent 3-lb acute weight gain on remote telemetry.',
          severity: 'Critical',
          priority: 'Immediate (Within 1 Hour)',
          escalatedBy: 'Dr. Sarah Bennett',
          escalatedTo: 'Heart Failure Attending on Call (Dr. Robert Sterling)',
          date: '2026-11-20 09:30 AM',
          status: 'Escalated',
          resolutionNotes: '',
          timeline: [
            { time: '2026-11-20 09:10 AM', event: 'Alert Generated', note: 'Central laboratory reported NT-proBNP critical threshold alert.' },
            { time: '2026-11-20 09:18 AM', event: 'Physician Review', note: 'Reviewed by Dr. Sarah Bennett. Alert acknowledged.' },
            { time: '2026-11-20 09:30 AM', event: 'Escalation Submitted', note: 'Escalated to Heart Failure Attending on Call (Dr. Robert Sterling).' }
          ]
        },
        {
          id: 'ESC-902',
          patientName: 'David Kim',
          patientId: 'P-10419',
          mrn: 'MRN-391048',
          relatedRecord: 'Abnormal Remote Blood Pressure Spike (158/92 mmHg)',
          escalationType: 'Remote Patient Monitoring Telemetry Alert',
          reason: 'Persistent systolic readings > 150 mmHg over 48 hours despite baseline therapy.',
          severity: 'Warning',
          priority: 'High (Within 4 Hours)',
          escalatedBy: 'Dr. Sarah Bennett',
          escalatedTo: 'Clinical Nurse Specialist / RPM Triage Team',
          date: '2026-11-19 14:15 PM',
          status: 'In Progress',
          resolutionNotes: 'Patient contacted; confirmed adherence lapse. Home readings re-evaluated.',
          timeline: [
            { time: '2026-11-19 14:00 PM', event: 'Telemetry Trigger', note: 'Automated RPM cellular monitor systolic threshold violation.' },
            { time: '2026-11-19 14:15 PM', event: 'Escalated to Triage', note: 'Escalated to Clinical Nurse Specialist.' },
            { time: '2026-11-19 15:00 PM', event: 'Triage Contact Made', note: 'Nurse spoke with patient; re-education on sodium restriction provided.' }
          ]
        }
      ];
    }

    if (!fac.notifications || fac.notifications.length === 0) {
      fac.notifications = [
        { id: 'NOTIF-101', type: 'Consultation Request', title: 'New Consultation Request Received', message: 'Marcus Vance requested in-person follow-up appointment.', time: '10 min ago', read: false, priority: 'Normal', link: 'appointments' },
        { id: 'NOTIF-102', type: 'Clinical Alert', title: 'Critical Potassium Level Alert', message: 'Serum Potassium flagged abnormal at 5.8 mEq/L for Ethan Brooks.', time: '25 min ago', read: false, priority: 'Critical', link: 'clinical-alerts' },
        { id: 'NOTIF-103', type: 'Prescription Request', title: 'Refill Request Pending Review', message: 'Metformin HCl 1000mg refill requested for Marcus Vance.', time: '45 min ago', read: false, priority: 'Normal', link: 'prescriptions' },
        { id: 'NOTIF-104', type: 'Consent Response', title: 'Consent Access Request Update', message: 'Pending consent evaluation for Charlotte Reed.', time: '1 hour ago', read: false, priority: 'Normal', link: 'consent-management' },
        { id: 'NOTIF-105', type: 'Laboratory Result', title: 'HbA1c & Lipid Panel Results Ready', message: 'Laboratory results ready for Marcus Vance.', time: '2 hours ago', read: true, priority: 'Normal', link: 'diagnostic-orders' },
        { id: 'NOTIF-106', type: 'Care Plan Update', title: 'Milestone Review Completed', message: 'Diabetes Care Plan v2 milestone progress updated to 78%.', time: '3 hours ago', read: true, priority: 'Normal', link: 'care-management' },
        { id: 'NOTIF-107', type: 'Follow-up Reminder', title: 'Scheduled Patient Follow-up', message: 'Ethan Brooks CHF post-decompensation follow-up on Nov 25.', time: 'Yesterday', read: true, priority: 'Normal', link: 'care-management' },
        { id: 'NOTIF-108', type: 'Escalated Task', title: 'Urgent Referral Escalated', message: 'Cardiology specialty referral ESC-901 assigned to Dr. Sterling.', time: 'Yesterday', read: true, priority: 'High', link: 'clinical-alerts' }
      ];
    }

    // Ensure comprehensive multi-tab appointments (at least 3-4 records for each of the 5 tabs)
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const dayAfterStr = new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0];
    const in3DaysStr = new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const twoDaysAgoStr = new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0];
    const threeDaysAgoStr = new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0];

    // Seed comprehensive appointments if needed
    if (!fac.appointments || fac.appointments.length < 15) {
      fac.appointments = [
        // 1. TODAY'S SCHEDULE (4 records)
        {
          id: 'APT-1001',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          time: '09:00 AM',
          date: todayStr,
          type: 'In-Person Consultation',
          reason: 'Quarterly Diabetic & Hypertensive Evaluation',
          checkInStatus: 'Checked-In',
          encounterStatus: 'In Progress',
          consultationStatus: 'In Progress',
          consentStatus: 'Approved',
          tabCategory: 'today',
          room: 'Exam Room 3B'
        },
        {
          id: 'APT-1002',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-10602',
          time: '10:15 AM',
          date: todayStr,
          type: 'In-Person Consultation',
          reason: 'Congestive Heart Failure Dyspnea Check',
          checkInStatus: 'Checked-In',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'today',
          room: 'Exam Room 3A'
        },
        {
          id: 'APT-1003',
          patientId: 'P-10419',
          patientName: 'David Kim',
          mrn: 'MRN-10419',
          time: '11:30 AM',
          date: todayStr,
          type: 'Teleconsultation',
          reason: 'Statin Tolerability & Lipid Panel Review',
          checkInStatus: 'Waiting Room',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'today',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1004',
          patientId: 'P-10601',
          patientName: 'Olivia Wilson',
          mrn: 'MRN-10601',
          time: '01:30 PM',
          date: todayStr,
          type: 'In-Person Consultation',
          reason: 'Post-Thyroidectomy TSH Titration Review',
          checkInStatus: 'Pending Arrival',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'today',
          room: 'Exam Room 3C'
        },

        // 2. UPCOMING CONSULTATIONS (4 records)
        {
          id: 'APT-1011',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          mrn: 'MRN-10382',
          time: '09:30 AM',
          date: tomorrowStr,
          type: 'In-Person Consultation',
          reason: 'Post-Surgical Abdominal Wound Healing Review',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Confirmed',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'upcoming',
          room: 'Room 204'
        },
        {
          id: 'APT-1012',
          patientId: 'P-10521',
          patientName: 'Daniel Harris',
          mrn: 'MRN-10521',
          time: '11:00 AM',
          date: dayAfterStr,
          type: 'Teleconsultation',
          reason: 'COPD Maintenance & Spirometry Review',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Confirmed',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'upcoming',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1013',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10603',
          time: '02:00 PM',
          date: in3DaysStr,
          type: 'In-Person Consultation',
          reason: 'Rheumatoid Arthritis Biologic Titration Assessment',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Confirmed',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'upcoming',
          room: 'Exam Room 3B'
        },
        {
          id: 'APT-1014',
          patientId: 'P-10550',
          patientName: 'Amara Okafor',
          mrn: 'MRN-10550',
          time: '10:30 AM',
          date: in3DaysStr,
          type: 'Teleconsultation',
          reason: 'Renal Glycemic Surveillance Follow-up',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Confirmed',
          consultationStatus: 'Scheduled',
          consentStatus: 'Approved',
          tabCategory: 'upcoming',
          room: 'Telehealth Portal'
        },

        // 3. PENDING CONSULTATION REQUESTS (4 records)
        {
          id: 'APT-1021',
          patientId: 'P-10714',
          patientName: 'James Foster',
          mrn: 'MRN-10714',
          time: '02:00 PM',
          date: tomorrowStr,
          type: 'In-Person Consultation',
          reason: 'Suspected Recurrent Atrial Fibrillation Palpitations',
          checkInStatus: 'Pending',
          encounterStatus: 'Pending',
          consultationStatus: 'Pending',
          consentStatus: 'Approved',
          tabCategory: 'pending-requests',
          room: 'Exam Room 3A'
        },
        {
          id: 'APT-1022',
          patientId: 'P-10712',
          patientName: 'Sophia Patel',
          mrn: 'MRN-10712',
          time: '03:30 PM',
          date: dayAfterStr,
          type: 'Teleconsultation',
          reason: 'Type 2 Diabetes CGM Out-of-Range Spike Review',
          checkInStatus: 'Pending',
          encounterStatus: 'Pending',
          consultationStatus: 'Pending',
          consentStatus: 'Approved',
          tabCategory: 'pending-requests',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1023',
          patientId: 'P-10801',
          patientName: 'Noah Anderson',
          mrn: 'MRN-10801',
          time: '01:00 PM',
          date: in3DaysStr,
          type: 'In-Person Consultation',
          reason: 'Severe Sleep Apnea CPAP Compliance Evaluation',
          checkInStatus: 'Pending',
          encounterStatus: 'Pending Review',
          consultationStatus: 'Pending',
          consentStatus: 'Approved',
          tabCategory: 'pending-requests',
          room: 'Exam Room 3B'
        },
        {
          id: 'APT-1024',
          patientId: 'P-10803',
          patientName: 'Liam Walker',
          mrn: 'MRN-10803',
          time: '11:15 AM',
          date: in3DaysStr,
          type: 'Teleconsultation',
          reason: 'Post-Operative Meniscal Repair Mobility Clearance',
          checkInStatus: 'Pending',
          encounterStatus: 'Pending',
          consultationStatus: 'Pending',
          consentStatus: 'Approved',
          tabCategory: 'pending-requests',
          room: 'Telehealth Portal'
        },

        // 4. PENDING CONSENT REQUESTS (4 records)
        {
          id: 'APT-1031',
          patientId: 'P-10603',
          patientName: 'Charlotte Reed',
          mrn: 'MRN-10603',
          time: '03:00 PM',
          date: tomorrowStr,
          type: 'Teleconsultation',
          reason: 'Rheumatoid Flare & Specialist Biologic Authorization',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Pending',
          consentRequired: 'Biologic Therapy & Telehealth Consent',
          tabCategory: 'pending-consent',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1032',
          patientId: 'P-10602',
          patientName: 'Ethan Brooks',
          mrn: 'MRN-10602',
          time: '02:15 PM',
          date: todayStr,
          type: 'In-Person Consultation',
          reason: 'Congestive Heart Failure Invasive Hemodynamic Monitoring',
          checkInStatus: 'Checked-In',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Restricted',
          consentRequired: 'Invasive Hemodynamic Data Exchange',
          tabCategory: 'pending-consent',
          room: 'Exam Room 3A'
        },
        {
          id: 'APT-1033',
          patientId: 'P-10804',
          patientName: 'Ava Robinson',
          mrn: 'MRN-10804',
          time: '04:00 PM',
          date: dayAfterStr,
          type: 'In-Person Consultation',
          reason: 'Osteoporosis Zoledronic Acid Infusion Protocol',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Pending',
          consentRequired: 'Intravenous Bisphosphonate Treatment Consent',
          tabCategory: 'pending-consent',
          room: 'Infusion Suite 2'
        },
        {
          id: 'APT-1034',
          patientId: 'P-10802',
          patientName: 'Mia Thompson',
          mrn: 'MRN-10802',
          time: '10:00 AM',
          date: in3DaysStr,
          type: 'Teleconsultation',
          reason: 'Genetic Screening & Hematology Risk Consultation',
          checkInStatus: 'Upcoming',
          encounterStatus: 'Scheduled',
          consultationStatus: 'Scheduled',
          consentStatus: 'Pending',
          consentRequired: 'Genomic Data Research & Cross-Facility Access',
          tabCategory: 'pending-consent',
          room: 'Telehealth Portal'
        },

        // 5. RECENT HISTORY (4 records)
        {
          id: 'APT-1041',
          patientId: 'P-10294',
          patientName: 'Marcus Vance',
          mrn: 'MRN-10294',
          time: '09:00 AM',
          date: yesterdayStr,
          type: 'In-Person Consultation',
          reason: 'Routine Diabetic Retinal & Neuropathy Surveillance',
          checkInStatus: 'Completed',
          encounterStatus: 'Completed',
          consultationStatus: 'Completed',
          consentStatus: 'Approved',
          outcome: 'Encounter completed. HbA1c 7.1%. Lisinopril maintained.',
          tabCategory: 'history',
          room: 'Exam Room 3B'
        },
        {
          id: 'APT-1042',
          patientId: 'P-10419',
          patientName: 'David Kim',
          mrn: 'MRN-10419',
          time: '02:30 PM',
          date: twoDaysAgoStr,
          type: 'Teleconsultation',
          reason: 'Lipid Profile Abnormal Result Discussion',
          checkInStatus: 'Completed',
          encounterStatus: 'Completed',
          consultationStatus: 'Completed',
          consentStatus: 'Approved',
          outcome: 'Encounter completed. Switched statin from Atorvastatin to Rosuvastatin 20mg.',
          tabCategory: 'history',
          room: 'Telehealth Portal'
        },
        {
          id: 'APT-1043',
          patientId: 'P-10382',
          patientName: 'Elena Rostova',
          mrn: 'MRN-10382',
          time: '11:00 AM',
          date: threeDaysAgoStr,
          type: 'In-Person Consultation',
          reason: 'Wound Debridement Suture Removal',
          checkInStatus: 'Cancelled',
          encounterStatus: 'Cancelled',
          consultationStatus: 'Cancelled',
          consentStatus: 'Approved',
          rejectionReason: 'Patient rescheduled due to acute family emergency',
          tabCategory: 'history',
          room: 'Exam Room 3B'
        },
        {
          id: 'APT-1044',
          patientId: 'P-10715',
          patientName: 'Grace Chen',
          mrn: 'MRN-10715',
          time: '01:15 PM',
          date: threeDaysAgoStr,
          type: 'Teleconsultation',
          reason: 'Cardiovascular Second Opinion Request',
          checkInStatus: 'Cancelled',
          encounterStatus: 'Rejected',
          consultationStatus: 'Rejected',
          consentStatus: 'Approved',
          rejectionReason: 'Referred to Cardiac Electrophysiology Department as outside standard ambulatory clinic scope',
          tabCategory: 'history',
          room: 'Telehealth Portal'
        }
      ];
    }

    // Fix Charlotte Reed and missing role/assignee on Tasks
    if (fac.tasks) {
      fac.tasks.forEach(t => {
        if (t.id === 'TSK-603' || t.title.includes('Charlotte Reed') || t.patientId === 'P-10603') {
          t.patientName = 'Charlotte Reed';
          t.patientId = 'P-10603';
          t.role = 'Clinical Pharmacist';
          t.assignee = 'Dr. Raymond Patel, PharmD';
        }
        if (!t.role || t.role === 'undefined') t.role = 'Clinical Staff';
        if (!t.assignee || t.assignee === 'undefined') t.assignee = 'Attending Physician';
        if (t.patientName === 'Clinical Pharmacist') {
          t.patientName = 'Charlotte Reed';
          t.patientId = 'P-10603';
          t.role = 'Clinical Pharmacist';
        }
      });
    }

    // Normalize patients and ensure unique MRNs
    fac.patients.forEach(p => normalizePatient(p));

    // Normalize appointments and enforce unique MRNs
    fac.appointments.forEach(a => {
      if (a.patientId) a.mrn = 'MRN-' + a.patientId.replace('P-', '');
      if (!a.encounterStatus) a.encounterStatus = a.consultationStatus || 'Scheduled';
      if (!a.consentStatus) a.consentStatus = 'Approved';
      if (typeof a.rejectionReason === 'undefined') a.rejectionReason = '';
    });

    // Enforce unique MRNs across all sub-collections
    const collections = ['prescriptions', 'prescriptionRequests', 'labOrders', 'imagingReports', 'carePlans', 'referrals', 'telemedicine', 'remoteMonitoring', 'alerts', 'consentRecords', 'additionalAccessRequests', 'escalations', 'followUps'];
    collections.forEach(colName => {
      if (fac[colName] && Array.isArray(fac[colName])) {
        fac[colName].forEach(item => {
          if (item.patientId) {
            item.mrn = 'MRN-' + item.patientId.replace('P-', '');
          }
        });
      }
    });
  }

  function normalizePatient(p) {
    if (!p) return null;
    if (!p.mrn) p.mrn = 'MRN-' + p.id.replace('P-', '');
    if (typeof p.isFavorite !== 'boolean') {
      p.isFavorite = (p.id === 'P-10294' || p.id === 'P-10602' || p.id === 'P-10419');
    }
    if (!p.flags) {
      p.flags = [];
      if (p.tags && p.tags.includes('High Risk')) p.flags.push('High Risk');
      if (p.conditions && p.conditions.some(c => c.toLowerCase().includes('chronic') || c.toLowerCase().includes('diabetes') || c.toLowerCase().includes('hypertension') || c.toLowerCase().includes('failure'))) {
        p.flags.push('Chronic Disease');
      }
      if (p.conditions && p.conditions.some(c => c.toLowerCase().includes('acute') || c.toLowerCase().includes('pneumonia') || c.toLowerCase().includes('bronchitis') || c.toLowerCase().includes('infection'))) {
        p.flags.push('Acute Condition');
      }
      if (p.tags && p.tags.includes('VIP')) p.flags.push('VIP');
      if (p.id === 'P-10419' && !p.flags.includes('VIP')) p.flags.push('VIP');
      if (p.flags.length === 0) p.flags.push('Chronic Disease');
    }
    if (!p.permissions) {
      const isMarcus = p.id === 'P-10294';
      const isEthan = p.id === 'P-10602';
      const isDavid = p.id === 'P-10419';
      const isCharlotte = p.id === 'P-10603';
      const isOlivia = p.id === 'P-10601';

      p.permissions = {
        demographics: 'Approved',
        medications: 'Approved',
        laboratoryReports: isMarcus ? 'Rejected' : (isDavid ? 'Pending' : 'Approved'),
        imagingReports: isCharlotte ? 'Pending' : 'Approved',
        clinicalNotes: (isDavid || (isEthan && p.flags && p.flags.includes('HF'))) ? 'Pending' : 'Approved',
        diagnoses: 'Approved',
        treatmentPlans: 'Approved',
        billing: (isEthan || isMarcus || isCharlotte) ? 'Restricted' : 'Approved',
        // Backward-compatibility aliases
        labs: isMarcus ? 'Rejected' : (isDavid ? 'Pending' : 'Approved'),
        notes: isDavid ? 'Pending' : 'Approved',
        plans: 'Approved'
      };
    }
    if (!p.previousVitals) {
      p.previousVitals = [
        { date: '2026-11-20', time: '09:00 AM', bp: p.vitals.bp || '136/84 mmHg', sys: 136, dia: 84, pulse: 74, hr: 74, rr: 16, spo2: 98, weight: 88, height: 176, bmi: 28.4, bg: 138, bgType: 'Fasting', cholesterol: '192 mg/dL', recordedBy: 'Dr. Sarah Bennett' },
        { date: '2026-11-05', time: '10:15 AM', bp: '142/88 mmHg', sys: 142, dia: 88, pulse: 78, hr: 78, rr: 16, spo2: 97, weight: 89, height: 176, bmi: 28.7, bg: 148, bgType: 'Random', cholesterol: '204 mg/dL', recordedBy: 'Dr. Sarah Bennett' },
        { date: '2026-10-12', time: '11:00 AM', bp: '146/90 mmHg', sys: 146, dia: 90, pulse: 82, hr: 82, rr: 18, spo2: 96, weight: 90, height: 176, bmi: 29.1, bg: 162, bgType: 'Fasting', cholesterol: '215 mg/dL', recordedBy: 'Dr. Sarah Bennett' }
      ];
    }
    if (!p.progressNotes) {
      p.progressNotes = [
        { id: 'PN-' + p.id + '-1', date: '2026-11-15 10:30 AM', author: 'Dr. Sarah Bennett', condition: 'Clinically Stable', response: 'Tolerating prescribed oral antihypertensive and glycemic therapy without reported orthostasis or adverse effects.', symptoms: 'Denies dyspnea, chest discomfort, or peripheral edema.', observations: 'Bilateral lung bases clear. S1/S2 present, regular rate. No peripheral pitting edema.', attachments: ['Vitals_Log_Nov15.pdf'] },
        { id: 'PN-' + p.id + '-2', date: '2026-10-20 02:15 PM', author: 'Dr. Sarah Bennett', condition: 'Mild Glycemic Elevation', response: 'Adjusted dietary carbohydrate targets; recommended 30 min daily aerobic walking.', symptoms: 'Occasional postprandial fatigue reported.', observations: 'Alert, oriented x3. Abdomen soft, non-tender. Monofilament sensory testing intact bilaterally.', attachments: [] }
      ];
    }
    if (!p.followUps) {
      p.followUps = [
        { id: 'FLP-' + p.id + '-1', date: '2026-12-10', time: '10:00 AM', reason: 'Routine Chronic Care Surveillance & Glycemic Review', type: 'In-Person Consultation', condition: 'Stable', previousVitals: 'BP 138/86 mmHg, BG 142 mg/dL', currentVitals: 'BP 132/82 mmHg, BG 128 mg/dL', notes: 'Assess updated HbA1c panel and ambulatory blood pressure log.', treatmentResponse: 'Adequate glycemic response to Metformin.', carePlanReview: 'Diabetes Care Plan v2 on track.', medicationReview: 'Continue current dosages.', nextFollowUp: '2027-03-10', status: 'Scheduled' }
      ];
    }
    if (!p.documents) {
      p.documents = [
        { id: 'DOC-' + p.id + '-1', title: 'Comprehensive Clinical Assessment Note', category: 'Medical Documents', fileName: 'Clinical_Assessment_' + p.id + '.pdf', uploadDate: '2026-10-15', uploadedBy: 'Dr. Sarah Bennett', description: 'Annual comprehensive health evaluation and chronic disease stratification note.', size: '1.2 MB' },
        { id: 'DOC-' + p.id + '-2', title: 'Baseline 12-Lead Electrocardiogram', category: 'Clinical Attachments', fileName: 'ECG_12Lead_' + p.id + '.pdf', uploadDate: '2026-09-22', uploadedBy: 'Cardiology Diagnostics Desk', description: 'Resting 12-lead ECG demonstrating normal sinus rhythm.', size: '850 KB' },
        { id: 'DOC-' + p.id + '-3', title: 'Verified Data Sharing Consent Form', category: 'Consent Documents', fileName: 'Consent_Authorization_' + p.id + '.pdf', uploadDate: '2026-01-15', uploadedBy: 'Institutional Health Information Desk', description: 'Patient signed electronic consent document for clinical data access and provider sharing.', size: '420 KB' }
      ];
    }
    if (!p.surgicalHistory) {
      p.surgicalHistory = p.id === 'P-10294' ? 'Appendectomy (1998), Left Inguinal Herniorrhaphy (2014)' : (p.id === 'P-10602' ? 'Coronary Artery Bypass Graft x2 (2020), Cholecystectomy (2012)' : 'No prior major surgical interventions reported.');
    }
    if (!p.familyHistory) {
      p.familyHistory = 'Father: Type 2 Diabetes Mellitus, Myocardial Infarction at age 62. Mother: Hypertension, Osteoarthritis.';
    }
    if (!p.diagnoses) {
      if (p.id === 'P-10294') {
        p.diagnoses = [
          { code: 'E11.9', name: 'Type 2 Diabetes Mellitus without complications', type: 'Primary', classification: 'Chronic', date: '2022-04-12', status: 'Active', notes: 'Managed with Metformin 1000mg BID and dietary moderation.' },
          { code: 'I10', name: 'Essential (primary) Hypertension', type: 'Secondary', classification: 'Chronic', date: '2021-09-18', status: 'Active', notes: 'Stable on Lisinopril 20mg daily. Ambulatory BP in control.' },
          { code: 'E78.5', name: 'Hyperlipidemia, unspecified', type: 'Secondary', classification: 'Chronic', date: '2023-01-20', status: 'Active', notes: 'Tolerating Atorvastatin 40mg nightly.' }
        ];
      } else if (p.id === 'P-10602') {
        p.diagnoses = [
          { code: 'I50.9', name: 'Heart failure, unspecified (HFrEF Stage C)', type: 'Primary', classification: 'Chronic', date: '2020-11-05', status: 'Active', notes: 'LVEF 35%. On guideline-directed medical therapy (Entresto, Carvedilol, Furosemide).' },
          { code: 'I48.91', name: 'Unspecified atrial fibrillation (Paroxysmal)', type: 'Secondary', classification: 'Chronic', date: '2021-03-14', status: 'Active', notes: 'Anticoagulated on Apixaban 5mg BID.' },
          { code: 'I25.10', name: 'Atherosclerotic heart disease of native coronary artery', type: 'Secondary', classification: 'Chronic', date: '2020-08-22', status: 'Active', notes: 'Status post CABG x2 in 2020.' }
        ];
      } else if (p.id === 'P-10419') {
        p.diagnoses = [
          { code: 'E78.00', name: 'Pure hypercholesterolemia, unspecified', type: 'Primary', classification: 'Chronic', date: '2023-05-10', status: 'Active', notes: 'Recently transitioned to Rosuvastatin 20mg daily.' },
          { code: 'J45.909', name: 'Unspecified asthma, uncomplicated', type: 'Secondary', classification: 'Chronic', date: '2019-11-12', status: 'Active', notes: 'Well-controlled. Albuterol HFA inhaler PRN.' }
        ];
      } else if (p.id === 'P-10601') {
        p.diagnoses = [
          { code: 'E89.0', name: 'Postsurgical hypothyroidism', type: 'Primary', classification: 'Chronic', date: '2024-02-18', status: 'Active', notes: 'Status post total thyroidectomy for benign multinodular goiter.' },
          { code: 'E20.9', name: 'Hypoparathyroidism, unspecified', type: 'Secondary', classification: 'Chronic', date: '2024-03-01', status: 'Active', notes: 'Maintained on Calcitriol and Calcium Carbonate.' }
        ];
      } else {
        p.diagnoses = [
          { code: 'M06.9', name: 'Rheumatoid arthritis, unspecified', type: 'Primary', classification: 'Chronic', date: '2023-08-14', status: 'Active', notes: 'Moderate-to-severe disease activity on Methotrexate 15mg weekly.' },
          { code: 'M25.50', name: 'Pain in unspecified joint (Bilateral MCP & PIP)', type: 'Secondary', classification: 'Acute', date: '2026-11-10', status: 'Active', notes: 'Recent flare evaluating biologic therapy escalation.' }
        ];
      }
    }
    if (!p.allergiesDetail) {
      if (p.id === 'P-10294') {
        p.allergiesDetail = [
          { allergen: 'Penicillin G & V', type: 'Drug', reaction: 'Severe Urticaria & Angioedema', severity: 'Critical', date: '2014-06-12', notes: 'Beta-lactam cross-reactivity warning active.' },
          { allergen: 'Shellfish / Iodine Radiocontrast', type: 'Food / Diagnostic', reaction: 'Mild Maculopapular Rash', severity: 'Moderate', date: '2018-09-04', notes: 'Pre-medicate with antihistamines if CT contrast required.' }
        ];
      } else if (p.id === 'P-10602') {
        p.allergiesDetail = [
          { allergen: 'Sulfa Antibiotics (Sulfamethoxazole)', type: 'Drug', reaction: 'Diffuse Erythema & Pruritus', severity: 'High', date: '2016-02-19', notes: 'Avoid sulfonamide antimicrobial agents.' }
        ];
      } else {
        p.allergiesDetail = [
          { allergen: 'No Known Drug Allergies (NKDA)', type: 'Clinical Verification', reaction: 'None Reported', severity: 'None', date: '2026-01-10', notes: 'Confirmed negative during baseline intake encounter.' }
        ];
      }
    }
    if (!p.procedures) {
      p.procedures = [
        { name: 'Diagnostic Colonoscopy Surveillance', date: '2024-04-18', provider: 'Dr. Gregory House, MD', facility: 'St. Jude Endoscopy Unit', findings: 'Normal colonic mucosa. Single 3mm hyperplastic polyp excised at descending colon.', status: 'Completed' },
        { name: 'Transthoracic Echocardiogram (TTE)', date: '2025-08-12', provider: 'Dr. Sarah Bennett', facility: 'St. Jude Cardiovascular Center', findings: 'Concentric LV remodeling. Normal wall motion. EF 58%.', status: 'Completed' }
      ];
    }
    if (!p.vaccinations) {
      p.vaccinations = [
        { name: 'Influenza Quadrivalent Inactivated (2026-2027)', date: '2026-10-04', dose: '0.5 mL IM', lot: 'FL-99028', provider: 'Brenda Moore, RN', status: 'Completed' },
        { name: 'COVID-19 Updated Monovalent mRNA Booster', date: '2026-09-18', dose: '0.3 mL IM', lot: 'CV-84912', provider: 'Brenda Moore, RN', status: 'Completed' },
        { name: 'Pneumococcal Conjugate 20-valent (Prevnar 20)', date: '2025-11-10', dose: '0.5 mL IM', lot: 'PCV-3310', provider: 'Mark Olsen, RN', status: 'Completed' },
        { name: 'Tetanus, Diphtheria, Pertussis (Tdap)', date: '2022-05-14', dose: '0.5 mL IM', lot: 'TD-11029', provider: 'Emily Ross, RN', status: 'Completed' }
      ];
    }
    if (!p.lifestyle) {
      p.lifestyle = {
        smoking: p.id === 'P-10294' ? 'Former Smoker (Quit 2018 · 15 pack-years)' : (p.id === 'P-10602' ? 'Former Smoker (Quit 2010 · 30 pack-years)' : 'Never Smoked'),
        alcohol: 'Light / Social (1-2 standard drinks weekly)',
        diet: 'Low Sodium, Low Glycemic Index Mediterranean Diet',
        exercise: 'Moderate aerobic walking 30 mins 3-4x weekly',
        occupation: 'Retired Educator'
      };
    }
    return p;
  }

  // Load from LocalStorage if available
  function initStore() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.facilityData && parsed.facilityData['st-jude']) {
          state = Object.assign(state, parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to parse localStorage state:', e);
    }

    // Ensure all collections and normalized patients are present
    Object.keys(state.facilityData).forEach(facId => {
      ensureFacilityCollections(state.facilityData[facId]);
    });

    if (!state.doctor) state.doctor = MedoraData.doctorProfile;
    if (!state.doctor.documents) state.doctor.documents = MedoraData.doctorProfile.documents;
    if (!state.doctor.availability) state.doctor.availability = MedoraData.doctorProfile.availability;
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        activeFacilityId: state.activeFacilityId,
        doctor: state.doctor,
        facilityData: state.facilityData,
        supportTickets: state.supportTickets,
        settings: state.settings,
        alertConfig: state.alertConfig
      }));
    } catch (e) {
      console.warn('Failed to save state to localStorage:', e);
    }
  }

  function subscribe(fn) {
    listeners.push(fn);
    return () => {
      listeners = listeners.filter(l => l !== fn);
    };
  }

  function notify(changeType, payload) {
    saveStore();
    listeners.forEach(fn => fn(changeType, payload));
  }

  // Authentication Helpers
  // Requirements: On initial fresh launch, show the Login screen!
  function isAuthenticated() {
    return localStorage.getItem(AUTH_KEY) === 'true';
  }

  function setAuthenticated(val) {
    localStorage.setItem(AUTH_KEY, val ? 'true' : 'false');
    notify('auth-change', val);
  }

  function isDoctorOnboarded() {
    return state.doctor && state.doctor.onboardingCompleted !== false;
  }

  function isSidebarCollapsed() {
    return localStorage.getItem(SIDEBAR_KEY) === 'true';
  }

  function setSidebarCollapsed(val) {
    localStorage.setItem(SIDEBAR_KEY, val ? 'true' : 'false');
    state.settings.sidebarCollapsed = val;
    notify('sidebar-change', val);
  }

  // Facility Management
  function getActiveFacility() {
    return state.facilities.find(f => f.id === state.activeFacilityId) || state.facilities[0];
  }

  function getActiveFacilityId() {
    return state.activeFacilityId;
  }

  function setFacility(facilityId) {
    if (state.facilityData[facilityId]) {
      state.activeFacilityId = facilityId;
      addAuditLog({
        user: state.doctor.name,
        action: 'Switched Active Healthcare Facility',
        module: 'Facility Management',
        record: getActiveFacility().name,
        status: 'Success',
        details: `Active portal context switched to ${getActiveFacility().name}.`
      });
      notify('facility-change', facilityId);
    }
  }

  function currentData() {
    return state.facilityData[state.activeFacilityId] || state.facilityData['st-jude'];
  }

  // Doctor Profile & Onboarding Management
  function getDoctorProfile() {
    return state.doctor;
  }

  function updateDoctorProfile(updates) {
    state.doctor = Object.assign({}, state.doctor, updates);
    addAuditLog({
      user: state.doctor.name,
      action: 'Updated Physician Profile & Credentials',
      module: 'Settings & Governance',
      record: state.doctor.name + ' (' + state.doctor.license + ')',
      status: 'Success',
      details: 'Physician credentials and preferences updated.'
    });
    notify('doctor-profile-updated', state.doctor);
    return state.doctor;
  }

  function registerDoctor(accountData) {
    state.doctor = {
      name: accountData.name || 'Dr. Alex Rivera',
      title: accountData.title || 'Attending Physician',
      license: accountData.license || 'MD-928410-IL',
      registrationNumber: accountData.registrationNumber || 'MED-IL-2026-4819',
      council: accountData.council || 'Illinois State Medical Board',
      email: accountData.email || 'alex.rivera@medora-health.org',
      institutionalEmail: accountData.email || 'alex.rivera@medora-health.org',
      phone: accountData.phone || '+1 (312) 555-4920',
      professionalPhone: accountData.phone || '+1 (312) 555-4920',
      altPhone: accountData.altPhone || '',
      dob: accountData.dob || '1988-09-14',
      gender: accountData.gender || 'Other',
      address: accountData.address || '',
      country: accountData.country || 'United States',
      state: accountData.state || 'Illinois',
      city: accountData.city || 'Chicago',
      specialty: accountData.specialty || 'General Internal Medicine',
      department: accountData.department || 'Department of Medicine',
      hospital: accountData.hospital || 'St. Jude Medical Center',
      qualifications: accountData.qualifications || 'MD, FACP',
      experience: accountData.experience || '8 Years Clinical Practice',
      npi: '1942008819',
      avatar: 'assets/images/dr-sarah-bennett.jpg',
      licenseVerificationStatus: 'Pending Verification',
      medoraVerificationStatus: 'Pending Verification',
      onboardingCompleted: false,
      onboardingStep: 1,
      documents: [],
      availability: {
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        hours: '09:00 AM - 05:00 PM',
        startTime: '09:00',
        endTime: '17:00',
        slotDuration: 30,
        inPerson: true,
        telemedicine: true,
        breakStart: '12:00 PM',
        breakEnd: '01:00 PM',
        unavailableDates: [],
        leaveDates: [],
        timeSlots: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM']
      }
    };
    saveStore();
    notify('doctor-registered', state.doctor);
    return state.doctor;
  }

  function completeOnboarding(onboardingData) {
    if (!state.doctor) registerDoctor({});
    state.doctor = Object.assign(state.doctor, onboardingData, {
      onboardingCompleted: true,
      onboardingStep: 4,
      licenseVerificationStatus: 'Pending Verification',
      medoraVerificationStatus: 'Pending Verification'
    });
    setAuthenticated(true);
    addAuditLog({
      user: state.doctor.name,
      action: 'Completed Physician Onboarding Wizard',
      module: 'Physician Onboarding',
      record: state.doctor.license,
      status: 'Success',
      details: 'Physician onboarding completed. Professional profile, documents, and schedule submitted for verification.'
    });
    notify('onboarding-completed', state.doctor);
    return state.doctor;
  }

  function uploadDoctorDocument(doc) {
    if (!state.doctor.documents) state.doctor.documents = [];
    doc.id = 'DOC-DR-' + Math.floor(100 + Math.random() * 900);
    doc.uploadDate = new Date().toISOString().split('T')[0];
    doc.status = 'Pending Verification';
    state.doctor.documents.push(doc);
    saveStore();
    notify('doctor-documents-updated', state.doctor.documents);
    return doc;
  }

  function removeDoctorDocument(docId) {
    if (!state.doctor.documents) return false;
    state.doctor.documents = state.doctor.documents.filter(d => d.id !== docId);
    saveStore();
    notify('doctor-documents-updated', state.doctor.documents);
    return true;
  }

  // Patients
  function getPatients() {
    return (currentData().patients || []).map(p => normalizePatient(p));
  }

  function getPatientById(id) {
    const list = getPatients();
    return list.find(p => p.id === id) || null;
  }

  function togglePatientFavorite(patientId) {
    const p = getPatientById(patientId);
    if (p) {
      p.isFavorite = !p.isFavorite;
      addAuditLog({
        user: state.doctor.name,
        action: p.isFavorite ? 'Added Patient to Favorites' : 'Removed Patient from Favorites',
        module: 'Patients & Vitals',
        record: `${p.name} (${p.id})`,
        status: 'Success',
        details: `Favorite status updated for patient ${p.name}.`
      });
      notify('patient-favorite-toggled', p);
      return p.isFavorite;
    }
    return false;
  }

  function getFavoritePatients() {
    return getPatients().filter(p => p.isFavorite === true);
  }

  function savePatientVitals(patientId, vitalsObj) {
    const p = getPatientById(patientId);
    if (p) {
      if (vitalsObj.bp) p.vitals.bp = vitalsObj.bp;
      if (vitalsObj.hr) p.vitals.hr = vitalsObj.hr + (vitalsObj.hr.includes('bpm') ? '' : ' bpm');
      if (vitalsObj.pulse) p.vitals.pulse = vitalsObj.pulse;
      if (vitalsObj.temp) p.vitals.temp = vitalsObj.temp + (vitalsObj.temp.includes('°') ? '' : ' °F');
      if (vitalsObj.spo2) p.vitals.spo2 = vitalsObj.spo2 + (vitalsObj.spo2.includes('%') ? '' : '%');
      if (vitalsObj.rr) p.vitals.rr = vitalsObj.rr + (vitalsObj.rr.includes('breaths') ? '' : ' breaths/min');
      if (vitalsObj.weight) p.vitals.weight = vitalsObj.weight + (vitalsObj.weight.includes('kg') ? '' : ' kg');
      if (vitalsObj.height) p.vitals.height = vitalsObj.height + (vitalsObj.height.includes('cm') ? '' : ' cm');
      if (vitalsObj.glucose) p.vitals.bloodGlucose = vitalsObj.glucose + (vitalsObj.glucose.includes('mg') ? '' : ' mg/dL');
      if (vitalsObj.glucoseType) p.vitals.glucoseReadingType = vitalsObj.glucoseType;
      if (vitalsObj.cholesterol) p.vitals.cholesterol = vitalsObj.cholesterol + (vitalsObj.cholesterol.includes('mg') ? '' : ' mg/dL');

      // Auto-calculate BMI from weight and height (Non-editable)
      const wVal = parseFloat(vitalsObj.weight);
      const hVal = parseFloat(vitalsObj.height);
      if (!isNaN(wVal) && !isNaN(hVal) && hVal > 0) {
        const hMeters = hVal / 100;
        p.vitals.bmi = (wVal / (hMeters * hMeters)).toFixed(1);
      }

      p.previousVitals = p.previousVitals || [];
      const entry = {
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        bp: p.vitals.bp,
        sys: parseInt(p.vitals.bp.split('/')[0]) || 120,
        dia: parseInt(p.vitals.bp.split('/')[1]) || 80,
        pulse: parseInt(vitalsObj.pulse) || 72,
        hr: parseInt(vitalsObj.hr) || 72,
        rr: parseInt(vitalsObj.rr) || 16,
        temp: parseFloat(vitalsObj.temp) || 98.6,
        spo2: parseInt(vitalsObj.spo2) || 98,
        weight: parseFloat(vitalsObj.weight) || 70,
        height: parseFloat(vitalsObj.height) || 170,
        bmi: parseFloat(p.vitals.bmi) || 24.2,
        bg: parseInt(vitalsObj.glucose) || 100,
        bgType: vitalsObj.glucoseType || 'Fasting',
        cholesterol: vitalsObj.cholesterol || '180 mg/dL',
        recordedBy: state.doctor.name
      };
      p.previousVitals.unshift(entry);

      addAuditLog({
        user: state.doctor.name,
        action: 'Recorded Patient Clinical Vitals',
        module: 'Patients & Vitals',
        record: `${p.name} (${p.id})`,
        status: 'Success',
        details: `Recorded vitals: BP ${p.vitals.bp}, HR ${p.vitals.hr}, SpO2 ${p.vitals.spo2}, BMI ${p.vitals.bmi}.`
      });

      notify('vitals-updated', p);
      return true;
    }
    return false;
  }

  function getProgressNotes(patientId) {
    const p = getPatientById(patientId);
    return p ? (p.progressNotes || []) : [];
  }

  function addProgressNote(patientId, note) {
    const p = getPatientById(patientId);
    if (p) {
      p.progressNotes = p.progressNotes || [];
      note.id = 'PN-' + Math.floor(100 + Math.random() * 900);
      note.date = note.date || new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
      note.author = note.author || state.doctor.name;
      p.progressNotes.unshift(note);
      addAuditLog({
        user: state.doctor.name,
        action: 'Recorded Clinical Progress Note',
        module: 'Patients & Progress Notes',
        record: `${p.name} (${p.id})`,
        status: 'Success',
        details: `Condition: ${note.condition}. Observations: ${note.observations || 'N/A'}`
      });
      notify('progress-notes-updated', p);
      return note;
    }
    return null;
  }

  function getPatientDocuments(patientId) {
    const p = getPatientById(patientId);
    return p ? (p.documents || []) : [];
  }

  function getAllDocuments() {
    const patients = getPatients();
    const all = [];
    patients.forEach(p => {
      (p.documents || []).forEach(d => {
        all.push({
          ...d,
          patientId: p.id,
          patientName: p.name,
          patientMrn: p.mrn || ('MRN-' + p.id.replace('P-', ''))
        });
      });
    });
    return all;
  }

  function addPatientDocument(patientId, doc) {
    const p = getPatientById(patientId);
    if (p) {
      p.documents = p.documents || [];
      doc.id = 'DOC-' + Math.floor(100 + Math.random() * 900);
      doc.uploadDate = new Date().toISOString().split('T')[0];
      doc.uploadedBy = state.doctor.name;
      p.documents.unshift(doc);
      addAuditLog({
        user: state.doctor.name,
        action: 'Uploaded Patient Clinical Document',
        module: 'Document Management',
        record: `${doc.title} (${p.name})`,
        status: 'Success',
        details: `Document category: ${doc.category}. File: ${doc.fileName}`
      });
      notify('patient-documents-updated', p);
      return doc;
    }
    return null;
  }

  function deletePatientDocument(patientId, docId) {
    const p = getPatientById(patientId);
    if (p && p.documents) {
      p.documents = p.documents.filter(d => d.id !== docId);
      notify('patient-documents-updated', p);
      return true;
    }
    return false;
  }

  // Appointments
  function getAppointments() {
    return currentData().appointments || [];
  }

  function addAppointment(apt) {
    apt.id = 'APT-' + Math.floor(1000 + Math.random() * 9000);
    apt.date = apt.date || new Date().toISOString().split('T')[0];
    apt.checkInStatus = apt.checkInStatus || 'Scheduled';
    apt.consultationStatus = apt.consultationStatus || 'Scheduled';
    apt.encounterStatus = apt.encounterStatus || 'Scheduled';
    apt.consentStatus = apt.consentStatus || 'Approved';
    apt.mrn = apt.mrn || ('MRN-' + (apt.patientId ? apt.patientId.replace('P-', '') : '999999'));
    currentData().appointments.unshift(apt);

    if (apt.type && apt.type.includes('Video')) {
      currentData().telemedicine.unshift({
        id: 'TEL-' + Math.floor(800 + Math.random() * 200),
        patientId: apt.patientId,
        patientName: apt.patientName,
        time: apt.time,
        date: apt.date,
        reason: apt.reason,
        waitingStatus: 'Scheduled Virtual Room',
        status: 'Scheduled',
        duration: 'Scheduled 20 min'
      });
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Booked New Patient Appointment',
      module: 'Appointments',
      record: `${apt.id} (${apt.patientName})`,
      status: 'Success',
      details: `${apt.type} scheduled for ${apt.patientName} on ${apt.date} at ${apt.time}.`
    });

    notify('appointments-updated', apt);
    return apt;
  }

  function acceptAppointment(aptId) {
    const apt = getAppointments().find(a => a.id === aptId);
    if (apt) {
      apt.encounterStatus = 'Confirmed';
      apt.consultationStatus = 'Scheduled';
      apt.checkInStatus = 'Confirmed';
      addAuditLog({
        user: state.doctor.name,
        action: 'Accepted Patient Consultation Request',
        module: 'Appointments',
        record: `${apt.id} (${apt.patientName})`,
        status: 'Success',
        details: `Consultation request accepted for ${apt.patientName} on ${apt.date}.`
      });
      notify('appointments-updated', apt);
      return true;
    }
    return false;
  }

  function rejectAppointment(aptId, reason, notes) {
    const apt = getAppointments().find(a => a.id === aptId);
    if (apt) {
      apt.encounterStatus = 'Rejected';
      apt.consultationStatus = 'Rejected';
      apt.checkInStatus = 'Declined';
      apt.rejectionReason = reason;
      apt.rejectionNotes = notes || '';
      addAuditLog({
        user: state.doctor.name,
        action: 'Rejected Patient Consultation Request',
        module: 'Appointments',
        record: `${apt.id} (${apt.patientName})`,
        status: 'Success',
        details: `Mandatory Rejection Reason: ${reason}. Notes: ${notes || 'None'}`
      });
      notify('appointments-updated', apt);
      return true;
    }
    return false;
  }

  function rescheduleAppointment(aptId, newDate, newTime) {
    const apt = getAppointments().find(a => a.id === aptId);
    if (apt) {
      apt.date = newDate;
      apt.time = newTime;
      addAuditLog({
        user: state.doctor.name,
        action: 'Rescheduled Appointment',
        module: 'Appointments',
        record: `${apt.id} (${apt.patientName})`,
        status: 'Success',
        details: `Modified appointment schedule to ${newDate} at ${newTime}.`
      });
      notify('appointments-updated', apt);
      return true;
    }
    return false;
  }

  function cancelAppointment(aptId, reason) {
    const list = getAppointments();
    const apt = list.find(a => a.id === aptId);
    if (apt) {
      apt.consultationStatus = 'Cancelled';
      apt.checkInStatus = 'Cancelled';
      apt.encounterStatus = 'Cancelled';
      addAuditLog({
        user: state.doctor.name,
        action: 'Cancelled Patient Appointment',
        module: 'Appointments',
        record: `${apt.id} (${apt.patientName})`,
        status: 'Success',
        details: `Reason: ${reason || 'Physician schedule adjustment'}`
      });
      notify('appointments-updated', apt);
      return true;
    }
    return false;
  }

  function updateAppointmentStatus(aptId, checkInStatus, consultationStatus) {
    const apt = getAppointments().find(a => a.id === aptId);
    if (apt) {
      if (checkInStatus) apt.checkInStatus = checkInStatus;
      if (consultationStatus) {
        apt.consultationStatus = consultationStatus;
        apt.encounterStatus = consultationStatus;
      }
      notify('appointments-updated', apt);
      return true;
    }
    return false;
  }

  // Prescription Requests
  function getPrescriptionRequests() {
    return currentData().prescriptionRequests || [];
  }

  function approvePrescriptionRequest(reqId) {
    const req = getPrescriptionRequests().find(r => r.id === reqId);
    if (req) {
      req.status = 'Approved';
      // Automatically generate new prescription
      addPrescription({
        patientId: req.patientId,
        patientName: req.patientName,
        medications: [
          {
            name: req.requestedMedication.split(' ')[0] || req.requestedMedication,
            formulation: 'Oral Tablet',
            strength: 'Standard Dosage',
            dosage: '1 Tablet',
            route: 'Oral',
            freq: 'Once Daily',
            duration: '90 Days',
            quantity: '90 Tablets',
            notes: 'Approved from patient refill request ' + req.id + '.',
            instructions: 'Take as directed with water.'
          }
        ],
        physicianNotes: 'Approved online refill request: ' + req.reason
      });
      addAuditLog({
        user: state.doctor.name,
        action: 'Approved Patient Prescription Request',
        module: 'Prescriptions',
        record: `${req.id} (${req.patientName})`,
        status: 'Success',
        details: `Approved prescription request for ${req.requestedMedication}.`
      });
      notify('prescriptions-updated', req);
      return true;
    }
    return false;
  }

  function declinePrescriptionRequest(reqId, reason) {
    const req = getPrescriptionRequests().find(r => r.id === reqId);
    if (req) {
      req.status = 'Declined';
      req.declineReason = reason;
      addAuditLog({
        user: state.doctor.name,
        action: 'Declined Patient Prescription Request',
        module: 'Prescriptions',
        record: `${req.id} (${req.patientName})`,
        status: 'Success',
        details: `Reason: ${reason}`
      });
      notify('prescriptions-updated', req);
      return true;
    }
    return false;
  }

  // Prescriptions (Supports Multiple Medications with Independent Notes)
  function getPrescriptions() {
    return currentData().prescriptions || [];
  }

  function getPrescriptionById(id) {
    return getPrescriptions().find(r => r.id === id || r.rxCode === id) || null;
  }

  function addPrescription(rx) {
    rx.id = 'RX-' + Math.floor(1000 + Math.random() * 9000);
    rx.rxCode = 'RX-2026-' + Math.floor(1000 + Math.random() * 9000);
    rx.date = rx.date || new Date().toISOString().split('T')[0];
    rx.physician = rx.physician || state.doctor.name;
    rx.status = rx.status || 'Active';

    // Normalize multiple medications
    if (rx.medications && Array.isArray(rx.medications)) {
      rx.medications = rx.medications.map((m, idx) => ({
        name: m.name || 'Medication ' + (idx + 1),
        formulation: m.formulation || 'Oral Tablet',
        strength: m.strength || '500 mg',
        dosage: m.dosage || '1 Tablet',
        route: m.route || 'Oral',
        freq: m.freq || 'Once Daily',
        duration: m.duration || '30 Days',
        quantity: m.quantity || '30 Tablets',
        notes: m.notes || '',
        instructions: m.instructions || 'Take with water.'
      }));
    } else {
      rx.medications = [
        {
          name: rx.medicationName || 'Amoxicillin',
          formulation: 'Oral Capsule',
          strength: '500 mg',
          dosage: '1 Capsule',
          route: 'Oral',
          freq: 'TID with food',
          duration: '10 Days',
          quantity: '30 Capsules',
          notes: rx.physicianNotes || 'Complete full course.',
          instructions: 'Take every 8 hours with meals.'
        }
      ];
    }

    currentData().prescriptions.unshift(rx);

    // Update patient active medication records
    const p = getPatientById(rx.patientId);
    if (p) {
      p.medications = p.medications || [];
      rx.medications.forEach(m => {
        p.medications.unshift({
          name: m.name,
          dosage: m.strength || m.dosage,
          freq: m.freq,
          route: m.route,
          notes: m.notes
        });
      });
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Issued Digital e-Prescription',
      module: 'Prescriptions',
      record: `${rx.rxCode} (${rx.patientName})`,
      status: 'Success',
      details: `Prescribed ${rx.medications.length} medication(s) for ${rx.patientName}.`
    });

    notify('prescriptions-updated', rx);
    return rx;
  }

  function cancelAndReissuePrescription(rxId, revisedMedications) {
    const rx = getPrescriptionById(rxId);
    if (rx) {
      rx.status = 'Cancelled & Reissued';
      const newRx = addPrescription({
        patientId: rx.patientId,
        patientName: rx.patientName,
        medications: revisedMedications || rx.medications,
        physicianNotes: `Reissued replacement for ${rx.rxCode}.`
      });
      addAuditLog({
        user: state.doctor.name,
        action: 'Cancelled & Reissued Prescription',
        module: 'Prescriptions',
        record: `${rx.rxCode} -> ${newRx.rxCode}`,
        status: 'Success',
        details: `Cancelled prior prescription and issued replacement ${newRx.rxCode}.`
      });
      notify('prescriptions-updated', newRx);
      return newRx;
    }
    return null;
  }

  function discontinuePrescriptionTherapy(rxId, medName, reasonData) {
    const rx = getPrescriptionById(rxId);
    if (!rx) return false;

    let medFound = false;
    if (rx.medications && rx.medications.length > 0) {
      rx.medications.forEach(m => {
        if (!medName || m.name.toLowerCase() === medName.toLowerCase()) {
          m.status = 'Discontinued';
          m.discontinuedDate = new Date().toISOString().split('T')[0];
          m.discontinuationReason = reasonData.reason;
          m.discontinuationNotes = reasonData.notes || '';
          m.discontinuedBy = state.doctor.name;
          medFound = true;
        }
      });
    }

    const allDiscontinued = (rx.medications || []).every(m => m.status === 'Discontinued');
    if (allDiscontinued || !medName) {
      rx.status = 'Discontinued';
      rx.discontinuedDate = new Date().toISOString().split('T')[0];
      rx.discontinuationReason = reasonData.reason;
      rx.discontinuationNotes = reasonData.notes || '';
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Discontinued Active Medication Therapy',
      module: 'Prescriptions',
      record: `${rx.rxCode} - ${medName || 'All Medications'}`,
      status: 'Success',
      details: `Reason: ${reasonData.reason}. Notes: ${reasonData.notes || 'None'}`
    });

    addProgressNote(rx.patientId, {
      date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
      author: state.doctor.name,
      condition: 'Medication Therapy Discontinuation',
      response: `Discontinued ${medName || 'medication therapy'}. Reason: ${reasonData.reason}`,
      symptoms: 'Therapy cessation',
      observations: reasonData.notes || 'Discontinued per physician order.'
    });

    notify('prescriptions-updated', rx);
    return true;
  }

  // Diagnostic Orders
  function getLabOrders() {
    return currentData().labOrders || [];
  }

  function getImagingReports() {
    return currentData().imagingReports || [];
  }

  function addDiagnosticOrder(order) {
    if (order.category === 'Imaging' || order.type === 'Imaging') {
      const img = {
        id: 'IMG-' + Math.floor(450 + Math.random() * 500),
        patientId: order.patientId,
        patientName: order.patientName,
        modality: order.testName || (order.studies && order.studies[0] ? order.studies[0].name : 'Diagnostic Study'),
        studies: order.studies || [{ name: order.testName || 'Diagnostic Study', modality: 'General', indication: order.clinicalReason, priority: order.priority || 'Routine' }],
        radiologist: 'Dr. Gregory House, MD',
        date: new Date().toISOString().split('T')[0],
        findings: 'Study completed per clinical requisition protocol. High-resolution DICOM slices uploaded to PACS.',
        impression: order.clinicalReason || 'Diagnostic study completed per physician requisition.',
        status: 'Results Ready',
        imageUrl: 'assets/images/chest-xray-sample.jpg'
      };
      currentData().imagingReports.unshift(img);
      addAuditLog({
        user: state.doctor.name,
        action: 'Ordered Diagnostic Imaging Study',
        module: 'Diagnostic Orders',
        record: `${img.id} (${img.patientName})`,
        status: 'Success',
        details: `Ordered ${img.modality} (${img.studies.length} study items) for ${img.patientName}.`
      });
      notify('diagnostics-updated', img);
      return img;
    } else {
      const lab = {
        id: 'LAB-' + Math.floor(200 + Math.random() * 300),
        patientId: order.patientId,
        patientName: order.patientName,
        testName: order.testName || (order.tests && order.tests[0] ? order.tests[0].name : 'Comprehensive Panel'),
        tests: order.tests || [{ name: order.testName || 'Comprehensive Panel', type: 'Pathology', reason: order.clinicalReason, instructions: order.specialInstructions }],
        date: new Date().toISOString().split('T')[0],
        status: 'Results Ready',
        priority: order.priority || 'Routine',
        clinicalIndication: order.clinicalReason || 'Routine clinical monitoring',
        results: [
          { name: order.testName || 'Laboratory Panel', value: 'Values WNL', unit: 'Standard', refRange: 'Standard', flag: 'Normal' }
        ]
      };
      currentData().labOrders.unshift(lab);
      addAuditLog({
        user: state.doctor.name,
        action: 'Requisitioned Laboratory Pathology Order',
        module: 'Diagnostic Orders',
        record: `${lab.id} (${lab.patientName})`,
        status: 'Success',
        details: `Ordered ${lab.testName} (${lab.tests.length} tests) for ${lab.patientName}.`
      });
      notify('diagnostics-updated', lab);
      return lab;
    }
  }

  function reviewLabOrder(orderId, physicianNotes) {
    const lab = getLabOrders().find(l => l.id === orderId);
    if (lab) {
      lab.status = 'Reviewed & Signed';
      lab.reviewedBy = state.doctor.name;
      lab.reviewDate = new Date().toISOString().split('T')[0];
      lab.physicianNotes = physicianNotes || 'Lab findings reviewed and discussed with care team.';
      addAuditLog({
        user: state.doctor.name,
        action: 'Reviewed & Signed Laboratory Findings',
        module: 'Diagnostic Orders',
        record: `${lab.id} (${lab.patientName})`,
        status: 'Success',
        details: `Signed off laboratory report ${lab.id}.`
      });
      notify('diagnostics-updated', lab);
      return true;
    }
    return false;
  }

  function addDiagnosticEscalation(orderId, category, escData) {
    const isImaging = (category === 'Imaging' || category === 'imaging');
    const list = isImaging ? currentData().imagingReports : currentData().labOrders;
    const order = list.find(o => o.id === orderId);
    if (!order) return null;

    const patient = getPatientById(order.patientId);

    const newEsc = {
      id: 'ESC-DIAG-' + Math.floor(100 + Math.random() * 900),
      orderId: order.id,
      orderCategory: isImaging ? 'Imaging' : 'Laboratory',
      patientId: order.patientId,
      patientName: order.patientName,
      patientMrn: order.mrn || (patient ? patient.mrn : 'MRN-10294'),
      criticalTest: escData.criticalTest || order.testName || order.modality || 'Diagnostic Study',
      criticalResult: escData.criticalResult || 'Critical Diagnostic Flag',
      priority: escData.priority || 'Critical STAT',
      escalateTo: escData.escalateTo,
      assignedProfessional: escData.assignedProfessional,
      reason: escData.reason,
      clinicalNotes: escData.notes,
      requiredAction: escData.requiredAction,
      responseDueDate: escData.responseDueDate,
      escalatedBy: state.doctor.name,
      date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
      status: 'Escalated',
      responseNotes: '',
      resolutionDetails: ''
    };

    order.escalated = true;
    order.escalationStatus = 'Escalated';
    order.escalations = order.escalations || [];
    order.escalations.unshift(newEsc);

    if (patient) {
      patient.escalationHistory = patient.escalationHistory || [];
      patient.escalationHistory.unshift(newEsc);
    }

    addProgressNote(order.patientId, {
      date: newEsc.date,
      author: state.doctor.name,
      condition: 'Critical Diagnostic Finding',
      response: `Escalated critical ${newEsc.criticalTest} (${newEsc.criticalResult}) to ${newEsc.assignedProfessional} (${newEsc.escalateTo}).`,
      symptoms: `Reason: ${newEsc.reason}`,
      observations: `Required Action: ${newEsc.requiredAction}. Notes: ${newEsc.clinicalNotes}`
    });

    addEscalation({
      patientId: order.patientId,
      patientName: order.patientName,
      reason: `[${order.id} Critical ${newEsc.criticalTest}] ${newEsc.reason}`,
      priority: newEsc.priority === 'Critical STAT' ? 'Critical' : 'High',
      severity: 'Critical',
      escalatedTo: `${newEsc.assignedProfessional} (${newEsc.escalateTo})`,
      clinicalInstructions: `Required Action: ${newEsc.requiredAction}. Response Due: ${newEsc.responseDueDate}. ${newEsc.clinicalNotes}`,
      escalationType: `Diagnostic: ${newEsc.criticalTest}`
    });

    notify('diagnostics-updated', order);
    notify('alerts-updated');
    notify('tasks-updated');
    notify('escalations-updated');
    return newEsc;
  }

  // Care Management & Programs
  function getCarePlans() {
    return currentData().carePlans || [];
  }

  function getCarePlanById(id) {
    return getCarePlans().find(c => c.id === id) || null;
  }

  function addCarePlan(cp) {
    cp.id = cp.id || ('CP-' + Math.floor(100 + Math.random() * 900));
    cp.startDate = cp.startDate || new Date().toISOString().split('T')[0];
    cp.status = cp.status || 'Active';
    
    // Calculate progress if goals present
    if (Array.isArray(cp.goals) && cp.goals.length > 0) {
      const achieved = cp.goals.filter(g => g.status === 'Achieved').length;
      cp.progress = Math.round((achieved / cp.goals.length) * 100);
    } else {
      cp.progress = cp.progress || 0;
    }

    cp.reviews = cp.reviews || [];
    cp.progressNotes = cp.progressNotes || [
      {
        date: `${cp.startDate} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        author: state.doctor.name,
        note: `Longitudinal care plan formulated and initiated for ${cp.patientName}. Baseline goals and multidisciplinary treatment protocols established.`
      }
    ];
    cp.history = cp.history || [
      {
        date: cp.startDate,
        event: 'Care Plan Initiated',
        author: state.doctor.name,
        details: `Formulated ${cp.title} with target review date ${cp.nextFollowUp || 'within 30 days'}.`
      }
    ];

    currentData().carePlans.unshift(cp);
    addAuditLog({
      user: state.doctor.name,
      action: 'Formulated Clinical Care Plan',
      module: 'Care Management',
      record: `${cp.id} (${cp.patientName})`,
      status: 'Success',
      details: `Formulated ${cp.title} for ${cp.patientName}.`
    });
    notify('care-plans-updated', cp);
    return cp;
  }

  function updateCarePlan(id, updates) {
    const cp = getCarePlanById(id);
    if (cp) {
      Object.assign(cp, updates);

      // Recalculate progress if goals updated
      if (Array.isArray(cp.goals) && cp.goals.length > 0 && updates.goals) {
        const achieved = cp.goals.filter(g => g.status === 'Achieved').length;
        cp.progress = Math.round((achieved / cp.goals.length) * 100);
      }

      cp.history = cp.history || [];
      cp.history.unshift({
        date: new Date().toISOString().split('T')[0],
        event: 'Care Plan Updated',
        author: state.doctor.name,
        details: `Care plan clinical specifications modified.`
      });

      addAuditLog({
        user: state.doctor.name,
        action: 'Updated Clinical Care Plan',
        module: 'Care Management',
        record: `${cp.id} (${cp.patientName})`,
        status: 'Success',
        details: `Updated details for ${cp.title}.`
      });

      notify('care-plans-updated', cp);
      return true;
    }
    return false;
  }

  function closeCarePlan(id, closureData) {
    const cp = getCarePlanById(id);
    if (cp) {
      const reason = typeof closureData === 'string' ? closureData : (closureData.reason || 'Treatment Completed');
      const notes = typeof closureData === 'object' && closureData.notes ? closureData.notes : '';
      const status = typeof closureData === 'object' && closureData.status ? closureData.status : (reason === 'Goals Achieved' || reason === 'Treatment Completed' ? 'Completed' : 'Closed');
      const date = typeof closureData === 'object' && closureData.date ? closureData.date : new Date().toISOString().split('T')[0];
      const goalStatus = typeof closureData === 'object' && closureData.goalStatus ? closureData.goalStatus : 'All defined targets concluded';

      cp.status = status;
      cp.closureReason = reason;
      cp.closureNotes = notes;
      cp.closureDate = date;
      cp.goalAchievementSummary = goalStatus;
      if (status === 'Completed') {
        cp.progress = 100;
        if (Array.isArray(cp.goals)) {
          cp.goals.forEach(g => { if (g.status === 'In Progress') g.status = 'Achieved'; });
        }
      }

      cp.history = cp.history || [];
      cp.history.unshift({
        date: date,
        event: `Care Plan ${status}`,
        author: state.doctor.name,
        details: `Reason: ${reason}. Notes: ${notes || 'None documented'}`
      });

      addAuditLog({
        user: state.doctor.name,
        action: `Closed Clinical Care Plan (${status})`,
        module: 'Care Management',
        record: `${cp.id} (${cp.patientName})`,
        status: 'Success',
        details: `Care plan marked as ${status}. Mandatory reason: ${reason}`
      });
      notify('care-plans-updated', cp);
      return true;
    }
    return false;
  }

  function reviewCarePlan(id, reviewData) {
    const cp = getCarePlanById(id);
    if (!cp) return false;

    const revId = 'REV-' + Math.floor(100 + Math.random() * 900);
    const revDate = reviewData.date || new Date().toISOString().split('T')[0];
    const reviewer = reviewData.reviewer || state.doctor.name;

    // Update goals status if provided
    if (reviewData.updatedGoals && Array.isArray(reviewData.updatedGoals) && Array.isArray(cp.goals)) {
      reviewData.updatedGoals.forEach(ug => {
        const existing = cp.goals.find(g => g.id === ug.id);
        if (existing) {
          existing.status = ug.status;
          if (ug.goal) existing.goal = ug.goal;
          if (ug.targetOutcome) existing.targetOutcome = ug.targetOutcome;
        }
      });
    }

    // Calculate milestone progress based on actual goal completion
    let calculatedProgress = cp.progress;
    if (Array.isArray(cp.goals) && cp.goals.length > 0) {
      const achievedCount = cp.goals.filter(g => g.status === 'Achieved').length;
      calculatedProgress = Math.round((achievedCount / cp.goals.length) * 100);
    }
    if (reviewData.progress !== undefined && reviewData.progress !== null && reviewData.progress !== '') {
      calculatedProgress = Number(reviewData.progress);
    }
    cp.progress = Math.min(100, Math.max(0, calculatedProgress));

    if (reviewData.nextReviewDate) {
      cp.nextFollowUp = reviewData.nextReviewDate;
      if (cp.followUpPlanning) {
        cp.followUpPlanning.nextDate = reviewData.nextReviewDate;
      }
    }

    const newReview = {
      id: revId,
      date: revDate,
      reviewer: reviewer,
      patientProgress: reviewData.patientProgress || `Milestone completion evaluated at ${cp.progress}%.`,
      vitals: reviewData.vitals || {},
      adherence: reviewData.adherence || 'High',
      notes: reviewData.notes || '',
      updatedGoals: reviewData.goalNotes || '',
      nextReviewDate: reviewData.nextReviewDate || cp.nextFollowUp,
      protocolDecision: reviewData.protocolDecision || 'Continue Current Protocol'
    };

    cp.reviews = cp.reviews || [];
    cp.reviews.unshift(newReview);

    cp.progressNotes = cp.progressNotes || [];
    cp.progressNotes.unshift({
      date: `${revDate} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      author: reviewer,
      note: `Clinical Review: ${newReview.notes} [Adherence: ${newReview.adherence}, Protocol Decision: ${newReview.protocolDecision}]`
    });

    cp.history = cp.history || [];
    cp.history.unshift({
      date: revDate,
      event: 'Milestone Review Completed',
      author: reviewer,
      details: `Progress evaluated to ${cp.progress}%. Decision: ${newReview.protocolDecision}.`
    });

    addAuditLog({
      user: reviewer,
      action: 'Reviewed Clinical Care Plan',
      module: 'Care Management',
      record: `${cp.id} (${cp.patientName})`,
      status: 'Success',
      details: `Conducted milestone review for ${cp.title}. Progress: ${cp.progress}%. Decision: ${newReview.protocolDecision}`
    });

    notify('care-plans-updated', cp);
    return newReview;
  }

  function getCarePrograms() {
    return currentData().carePrograms || [];
  }

  function getCareProgramById(id) {
    return getCarePrograms().find(p => p.id === id) || null;
  }

  function addCareProgram(prog) {
    if (!prog.id) {
      const allProg = getCarePrograms();
      const nextNum = allProg.length + 1;
      prog.id = 'CP-PROG-' + (nextNum < 10 ? '0' + nextNum : nextNum);
    }
    prog.status = prog.status || 'Active';
    prog.enrolledPatientsData = prog.enrolledPatientsData || [];
    prog.enrolledCount = prog.enrolledPatientsData.length;
    prog.onTrackCount = prog.enrolledPatientsData.filter(p => p.status === 'On Track').length;
    prog.needsReviewCount = prog.enrolledPatientsData.filter(p => p.status === 'Needs Review').length;

    prog.outcomes = prog.outcomes || {
      totalEnrolled: prog.enrolledCount,
      meetingGoals: prog.onTrackCount,
      requiringReview: prog.needsReviewCount,
      goalAchievementRate: prog.enrolledCount > 0 ? Math.round((prog.onTrackCount / prog.enrolledCount) * 100) : 0,
      clinicalNotes: prog.description || 'Program cohort established with active surveillance protocols.'
    };

    prog.timeline = prog.timeline || [];
    prog.milestones = prog.milestones || [];
    prog.reviews = prog.reviews || [];

    currentData().carePrograms.unshift(prog);
    addAuditLog({
      user: state.doctor.name,
      action: 'Created Care Program',
      module: 'Care Management',
      record: `${prog.id} (${prog.name})`,
      status: 'Success',
      details: `Formulated institutional disease management program: ${prog.name}. Initial enrolled cohort: ${prog.enrolledCount} patients.`
    });

    notify('care-programs-updated', prog);
    return prog;
  }

  function enrollPatientsInProgram(programId, newPatients) {
    const prog = getCareProgramById(programId);
    if (!prog) return false;

    prog.enrolledPatientsData = prog.enrolledPatientsData || [];
    let addedCount = 0;

    newPatients.forEach(newP => {
      const exists = prog.enrolledPatientsData.some(p => p.patientId === newP.patientId);
      if (!exists) {
        prog.enrolledPatientsData.push(newP);
        addedCount++;
      }
    });

    prog.enrolledCount = prog.enrolledPatientsData.length;
    prog.onTrackCount = prog.enrolledPatientsData.filter(p => p.status === 'On Track').length;
    prog.needsReviewCount = prog.enrolledPatientsData.filter(p => p.status === 'Needs Review').length;

    if (prog.outcomes) {
      prog.outcomes.totalEnrolled = prog.enrolledCount;
      prog.outcomes.meetingGoals = prog.onTrackCount;
      prog.outcomes.requiringReview = prog.needsReviewCount;
      prog.outcomes.goalAchievementRate = prog.enrolledCount > 0 ? Math.round((prog.onTrackCount / prog.enrolledCount) * 100) : 0;
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Enrolled Patients in Care Program',
      module: 'Care Management',
      record: `${prog.id} (${prog.name})`,
      status: 'Success',
      details: `Enrolled ${addedCount} additional patient(s) into cohort.`
    });

    notify('care-programs-updated', prog);
    return addedCount;
  }

  function updateCareProgram(id, updates) {
    const prog = getCareProgramById(id);
    if (prog) {
      Object.assign(prog, updates);
      notify('care-programs-updated', prog);
      return true;
    }
    return false;
  }

  function reviewCareProgram(id, reviewData) {
    const prog = getCareProgramById(id);
    if (!prog) return false;

    if (reviewData.notes) {
      prog.outcomes = prog.outcomes || {};
      prog.outcomes.clinicalNotes = reviewData.notes + ' (Updated on ' + (reviewData.date || new Date().toISOString().split('T')[0]) + ')';
    }
    if (reviewData.nextReviewDate) {
      prog.nextReviewDate = reviewData.nextReviewDate;
    }
    if (reviewData.status) {
      prog.status = reviewData.status;
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Reviewed Care Program',
      module: 'Care Management',
      record: `${prog.id} (${prog.name})`,
      status: 'Success',
      details: `Reviewed program metrics and cohort outcomes for ${prog.name}.`
    });

    notify('care-programs-updated', prog);
    return true;
  }

  // Follow-ups
  function getFollowUps(patientId) {
    const all = currentData().followUps || [];
    if (patientId) return all.filter(f => f.patientId === patientId);
    return all;
  }

  function addFollowUp(flp) {
    flp.id = 'FLP-' + Math.floor(100 + Math.random() * 900);
    flp.status = flp.status || 'Scheduled';
    currentData().followUps.unshift(flp);

    const p = getPatientById(flp.patientId);
    if (p) {
      p.followUps = p.followUps || [];
      p.followUps.unshift(flp);
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Scheduled Patient Clinical Follow-up',
      module: 'Follow-ups & Care Management',
      record: `${flp.id} (${flp.patientName})`,
      status: 'Success',
      details: `Scheduled follow-up on ${flp.followUpDate} for ${flp.reason}.`
    });

    notify('followups-updated', flp);
    return flp;
  }

  function updateFollowUp(id, updates) {
    const flp = (currentData().followUps || []).find(f => f.id === id);
    if (flp) {
      Object.assign(flp, updates);
      notify('followups-updated', flp);
      return true;
    }
    return false;
  }

  function completeFollowUp(id, notes) {
    const flp = (currentData().followUps || []).find(f => f.id === id);
    if (flp) {
      flp.status = 'Completed';
      flp.completedNotes = notes || 'Follow-up encounter successfully completed.';
      addAuditLog({
        user: state.doctor.name,
        action: 'Completed Patient Clinical Follow-up',
        module: 'Follow-ups & Care Management',
        record: `${flp.id} (${flp.patientName})`,
        status: 'Success',
        details: flp.completedNotes
      });
      notify('followups-updated', flp);
      return true;
    }
    return false;
  }

  // Tasks & Referrals
  function getTasks() {
    return currentData().tasks || [];
  }

  function addTask(task) {
    task.id = 'TSK-' + Math.floor(100 + Math.random() * 900);
    task.createdDate = new Date().toISOString().split('T')[0];
    task.status = 'Pending';
    currentData().tasks.unshift(task);
    addAuditLog({
      user: state.doctor.name,
      action: 'Created Multidisciplinary Clinical Task',
      module: 'Tasks & Referrals',
      record: `${task.id} (${task.title})`,
      status: 'Success',
      details: `Task assigned to ${task.assignee}. Priority: ${task.priority}.`
    });
    notify('tasks-updated', task);
    return task;
  }

  function updateTaskStatus(taskId, status) {
    const task = getTasks().find(t => t.id === taskId);
    if (task) {
      task.status = status;
      notify('tasks-updated', task);
      return true;
    }
    return false;
  }

  function getReferrals() {
    return currentData().referrals || [];
  }

  function addReferral(ref) {
    ref.id = 'REF-' + Math.floor(100 + Math.random() * 900);
    ref.date = new Date().toISOString().split('T')[0];
    ref.status = 'Pending Triage';
    currentData().referrals.unshift(ref);
    addAuditLog({
      user: state.doctor.name,
      action: 'Submitted Patient Specialty Referral',
      module: 'Tasks & Referrals',
      record: `${ref.id} (${ref.patientName})`,
      status: 'Success',
      details: `Referred to ${ref.specialty} (${ref.specialistName}).`
    });
    notify('referrals-updated', ref);
    return ref;
  }

  // Telemedicine
  function getTelemedicine() {
    return currentData().telemedicine || [];
  }

  function getTelemedicineById(id) {
    if (!id) return null;
    return getTelemedicine().find(t => t.id === id || t.patientId === id || (t.id && t.id.toLowerCase() === id.toLowerCase())) || null;
  }

  function updateTelemedicineStatus(id, status) {
    const encounter = getTelemedicineById(id);
    if (encounter) {
      encounter.status = status;
      notify('telemedicine-updated', encounter);
      return true;
    }
    return false;
  }

  // Doctor Online / Offline Status
  function getDoctorOnlineStatus() {
    return localStorage.getItem('medora_doctor_online_status') || 'Online';
  }

  function setDoctorOnlineStatus(status) {
    const s = (status === 'Offline') ? 'Offline' : 'Online';
    localStorage.setItem('medora_doctor_online_status', s);
    if (state.doctor) {
      state.doctor.onlineStatus = s;
    }
    notify('doctor-online-status-changed', s);
    return s;
  }

  // Remote Patient Monitoring (RPM)
  function generateDefaultRpmReadings(r) {
    if (r.patientId === 'P-10602') {
      return [
        { id: 'RD-201', date: '2026-11-20 09:15 AM', vitalType: 'Blood Pressure', current: '146/92 mmHg', previous: '142/88 mmHg', diff: '+4/4 mmHg', trendDir: 'up', refRange: '< 130/80 mmHg', clinicalStatus: 'Critical', dataSource: 'Connected Device Reading', verificationStatus: 'Pending Review' },
        { id: 'RD-202', date: '2026-11-20 07:15 AM', vitalType: 'Body Weight', current: '188.4 lbs', previous: '185.3 lbs', diff: '+3.1 lbs', trendDir: 'up', refRange: '182 - 185 lbs', clinicalStatus: 'Critical', dataSource: 'Connected Device Reading', verificationStatus: 'Pending Review' },
        { id: 'RD-203', date: '2026-11-19 08:00 AM', vitalType: 'Blood Pressure', current: '142/88 mmHg', previous: '138/84 mmHg', diff: '+4/4 mmHg', trendDir: 'up', refRange: '< 130/80 mmHg', clinicalStatus: 'Warning', dataSource: 'Connected Device Reading', verificationStatus: 'Pending Review' },
        { id: 'RD-204', date: '2026-11-19 07:10 AM', vitalType: 'Body Weight', current: '186.8 lbs', previous: '185.3 lbs', diff: '+1.5 lbs', trendDir: 'up', refRange: '182 - 185 lbs', clinicalStatus: 'Warning', dataSource: 'Connected Device Reading', verificationStatus: 'Reviewed' },
        { id: 'RD-205', date: '2026-11-18 09:00 AM', vitalType: 'Oxygen Saturation', current: '95%', previous: '96%', diff: '-1%', trendDir: 'down', refRange: '95 - 100%', clinicalStatus: 'Normal', dataSource: 'Connected Device Reading', verificationStatus: 'Clinically Verified' },
        { id: 'RD-206', date: '2026-11-18 07:05 AM', vitalType: 'Heart Rate', current: '84 bpm', previous: '80 bpm', diff: '+4 bpm', trendDir: 'up', refRange: '60 - 100 bpm', clinicalStatus: 'Normal', dataSource: 'Connected Device Reading', verificationStatus: 'Clinically Verified' }
      ];
    } else if (r.patientId === 'P-10294') {
      return [
        { id: 'RD-101', date: '2026-11-20 08:30 AM', vitalType: 'Blood Glucose', current: '142 mg/dL', previous: '136 mg/dL', diff: '+6 mg/dL', trendDir: 'up', refRange: '80 - 130 mg/dL', clinicalStatus: 'Warning', dataSource: 'Connected Device Reading', verificationStatus: 'Pending Review' },
        { id: 'RD-102', date: '2026-11-20 08:00 AM', vitalType: 'Blood Pressure', current: '138/88 mmHg', previous: '134/84 mmHg', diff: '+4/4 mmHg', trendDir: 'up', refRange: '< 130/80 mmHg', clinicalStatus: 'Warning', dataSource: 'Connected Device Reading', verificationStatus: 'Pending Review' },
        { id: 'RD-103', date: '2026-11-19 09:00 PM', vitalType: 'Blood Glucose', current: '158 mg/dL', previous: '142 mg/dL', diff: '+16 mg/dL', trendDir: 'up', refRange: '80 - 130 mg/dL', clinicalStatus: 'Warning', dataSource: 'Connected Device Reading', verificationStatus: 'Reviewed' },
        { id: 'RD-104', date: '2026-11-19 12:45 PM', vitalType: 'Blood Glucose', current: '136 mg/dL', previous: '140 mg/dL', diff: '-4 mg/dL', trendDir: 'down', refRange: '80 - 130 mg/dL', clinicalStatus: 'Normal', dataSource: 'Patient-Reported Reading', verificationStatus: 'Reviewed' },
        { id: 'RD-105', date: '2026-11-18 07:15 AM', vitalType: 'Heart Rate', current: '76 bpm', previous: '76 bpm', diff: '0 bpm', trendDir: 'unchanged', refRange: '60 - 100 bpm', clinicalStatus: 'Normal', dataSource: 'Connected Device Reading', verificationStatus: 'Clinically Verified' },
        { id: 'RD-106', date: '2026-11-17 08:00 AM', vitalType: 'Body Weight', current: '184.2 lbs', previous: '184.5 lbs', diff: '-0.3 lbs', trendDir: 'down', refRange: '175 - 185 lbs', clinicalStatus: 'Normal', dataSource: 'Connected Device Reading', verificationStatus: 'Clinically Verified' }
      ];
    } else {
      return [
        { id: 'RD-301', date: '2026-11-20 08:15 AM', vitalType: 'Blood Pressure', current: '128/82 mmHg', previous: '126/80 mmHg', diff: '+2/2 mmHg', trendDir: 'up', refRange: '< 130/80 mmHg', clinicalStatus: 'Normal', dataSource: 'Connected Device Reading', verificationStatus: 'Reviewed' },
        { id: 'RD-302', date: '2026-11-19 08:30 AM', vitalType: 'Heart Rate', current: '68 bpm', previous: '70 bpm', diff: '-2 bpm', trendDir: 'down', refRange: '60 - 100 bpm', clinicalStatus: 'Normal', dataSource: 'Connected Device Reading', verificationStatus: 'Clinically Verified' }
      ];
    }
  }

  function generateDefaultRpmAlerts(r) {
    if (r.patientId === 'P-10602') {
      return [
        { id: 'RPM-ALT-201', patientId: 'P-10602', patientName: 'Ethan Brooks', vitalType: 'Body Weight', abnormalReading: '188.4 lbs (+3.1 lbs / 48h)', refRange: '182 - 185 lbs', description: 'Rapid weight gain over 3 lbs within 48 hours indicative of early decompensated congestive heart failure.', severity: 'Critical', date: '2026-11-20 07:20 AM', status: 'Active', acknowledged: false, resolved: false },
        { id: 'RPM-ALT-202', patientId: 'P-10602', patientName: 'Ethan Brooks', vitalType: 'Blood Pressure', abnormalReading: '146/92 mmHg', refRange: '< 130/80 mmHg', description: 'Cellular blood pressure monitor registered systolic spike of 146/92 mmHg.', severity: 'Critical', date: '2026-11-20 09:18 AM', status: 'Active', acknowledged: false, resolved: false }
      ];
    } else if (r.patientId === 'P-10294') {
      return [
        { id: 'RPM-ALT-101', patientId: 'P-10294', patientName: 'Marcus Vance', vitalType: 'Blood Glucose', abnormalReading: '158 mg/dL', refRange: '80 - 130 mg/dL', description: 'Post-prandial blood glucose elevation above target range detected via Dexcom G7.', severity: 'Warning', date: '2026-11-19 09:05 PM', status: 'Active', acknowledged: false, resolved: false }
      ];
    }
    return [];
  }

  function generateDefaultRpmNotes(r) {
    if (r.patientId === 'P-10602') {
      return [
        { id: 'NOTE-201', patientId: 'P-10602', patientName: 'Ethan Brooks', doctorName: state.doctor.name, date: '2026-11-19 11:30 AM', vitalReading: '142/88 mmHg, 186.8 lbs', observations: 'Weight trending upwards by 1.5 lbs. Advised strict 2g sodium diet adherence and to report any ankle edema.', reviewFindings: 'Borderline fluid retention.', recommendedAction: 'Continue current Furosemide dosage; re-evaluate tomorrow morning.', followupRequired: 'Daily telemetry review' }
      ];
    } else if (r.patientId === 'P-10294') {
      return [
        { id: 'NOTE-101', patientId: 'P-10294', patientName: 'Marcus Vance', doctorName: state.doctor.name, date: '2026-11-18 10:15 AM', vitalReading: '138/84 mmHg, Glucose 136 mg/dL', observations: 'Patient demonstrated good compliance with morning Metformin dosing. Blood glucose slightly elevated post-prandial but within acceptable range.', reviewFindings: 'Sub-acute elevation, no acute distress.', recommendedAction: 'Continue current Metformin and dietary monitoring.', followupRequired: 'Routine 4-week review' }
      ];
    }
    return [];
  }

  function generateDefaultRpmFollowUps(r) {
    if (r.patientId === 'P-10602') {
      return [
        { id: 'FU-RPM-201', patientId: 'P-10602', patientName: 'Ethan Brooks', reason: 'Post-decompensation surveillance and repeat BNP check', relatedVital: 'Weight & Blood Pressure', dueDate: '2026-11-25', time: '10:00 AM', priority: 'High', assignedTo: state.doctor.name, status: 'Scheduled' }
      ];
    }
    return [
      { id: 'FU-RPM-101', patientId: r.patientId, patientName: r.patientName, reason: 'Review monthly physiological telemetry trends', relatedVital: r.latestReading, dueDate: '2026-12-05', time: '02:00 PM', priority: 'Normal', assignedTo: state.doctor.name, status: 'Scheduled' }
    ];
  }

  function generateDefaultRpmEscalations(r) {
    if (r.patientId === 'P-10602') {
      return [
        { id: 'ESC-RPM-201', patientId: 'P-10602', patientName: 'Ethan Brooks', relatedItem: 'Weight gain +3.1 lbs / 48h', reason: 'Impending cardiac decompensation and fluid overload', priority: 'Critical', escalatedBy: state.doctor.name, escalatedTo: 'Heart Failure Specialty Clinic', date: '2026-11-20 07:30 AM', status: 'Active', clinicalInstructions: 'Stat telephonic patient contact and consider doubling oral diuretic dose.', resolutionNotes: '' }
      ];
    }
    return [];
  }

  function getRemoteMonitoring() {
    const list = currentData().remoteMonitoring || [];
    list.forEach((r, idx) => {
      if (!r.id) r.id = 'RPM-' + (idx + 101);
      if (!r.mrn && r.patientId) r.mrn = 'MRN-' + r.patientId.replace('P-', '');
      if (!r.readings || r.readings.length === 0) r.readings = generateDefaultRpmReadings(r);
      if (!r.alerts) r.alerts = generateDefaultRpmAlerts(r);
      if (!r.notes) r.notes = generateDefaultRpmNotes(r);
      if (!r.followups) r.followups = generateDefaultRpmFollowUps(r);
      if (!r.escalations) r.escalations = generateDefaultRpmEscalations(r);

      const hasPendingReadings = (r.readings || []).some(rd => rd.verificationStatus === 'Pending Review');
      const hasActiveAlerts = (r.alerts || []).some(a => !a.resolved);
      if (!r.reviewStatus) {
        r.reviewStatus = (hasPendingReadings || hasActiveAlerts) ? 'Pending Review' : 'Reviewed';
      }
    });
    return list;
  }

  function reviewRemoteMonitoring(recordId, actionNote, followUpNeeded) {
    const record = getRemoteMonitoring().find(r => r.id === recordId || r.patientId === recordId);
    if (record) {
      record.status = 'Reviewed';
      record.reviewStatus = 'Reviewed';
      record.alertStatus = 'Physician Reviewed';
      record.reviewedBy = state.doctor.name;
      record.reviewedAt = new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
      record.physicianReview = actionNote || 'Reviewed home telemetry parameters; vitals within expected clinical range.';
      
      if (record.readings) {
        record.readings.forEach(rd => {
          if (rd.verificationStatus === 'Pending Review' || rd.verificationStatus === 'Not Verified') {
            rd.verificationStatus = 'Reviewed';
            rd.reviewedBy = state.doctor.name;
            rd.reviewedAt = record.reviewedAt;
          }
        });
      }

      addAuditLog({
        user: state.doctor.name,
        action: 'Reviewed Remote Telemetry Telemonitoring Alert',
        module: 'Remote Patient Monitoring',
        record: `${record.id} (${record.patientName})`,
        status: 'Success',
        details: record.physicianReview
      });

      notify('rpm-updated', record);
      return true;
    }
    return false;
  }

  function addRpmNote(patientId, note) {
    const record = getRemoteMonitoring().find(r => r.patientId === patientId);
    if (record) {
      record.notes = record.notes || [];
      const newNote = {
        id: 'NOTE-' + Math.floor(100 + Math.random() * 900),
        patientId: patientId,
        patientName: record.patientName,
        doctorName: state.doctor.name,
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        vitalReading: note.vitalReading || record.latestReading,
        observations: note.observations,
        reviewFindings: note.reviewFindings,
        recommendedAction: note.recommendedAction,
        followupRequired: note.followupRequired || 'No immediate follow-up required',
        additionalNotes: note.additionalNotes || ''
      };
      record.notes.unshift(newNote);

      addProgressNote(patientId, {
        date: newNote.date,
        author: state.doctor.name,
        condition: record.condition,
        response: newNote.observations,
        symptoms: 'RPM Review: ' + newNote.reviewFindings,
        observations: newNote.recommendedAction
      });

      notify('rpm-updated', record);
      return newNote;
    }
    return null;
  }

  function addRpmFollowUp(patientId, fu) {
    const record = getRemoteMonitoring().find(r => r.patientId === patientId);
    if (record) {
      record.followups = record.followups || [];
      const newFu = {
        id: 'FU-' + Math.floor(100 + Math.random() * 900),
        patientId: patientId,
        patientName: record.patientName,
        reason: fu.reason,
        relatedVital: fu.relatedVital || record.latestReading,
        dueDate: fu.dueDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        time: fu.time || '10:00 AM',
        priority: fu.priority || 'Normal',
        assignedTo: fu.assignedTo || state.doctor.name,
        instructions: fu.instructions || '',
        notes: fu.notes || '',
        status: 'Scheduled'
      };
      record.followups.unshift(newFu);

      addTask({
        patientId: patientId,
        patientName: record.patientName,
        title: `RPM Follow-up: ${newFu.reason}`,
        category: 'Follow-up',
        priority: newFu.priority,
        dueDate: newFu.dueDate,
        status: 'Pending',
        assignedTo: newFu.assignedTo,
        instructions: newFu.instructions
      });

      notify('rpm-updated', record);
      return newFu;
    }
    return null;
  }

  function addRpmEscalation(patientId, esc) {
    const record = getRemoteMonitoring().find(r => r.patientId === patientId);
    if (record) {
      record.escalations = record.escalations || [];
      const newEsc = {
        id: 'ESC-RPM-' + Math.floor(100 + Math.random() * 900),
        patientId: patientId,
        patientName: record.patientName,
        relatedItem: esc.relatedItem || record.latestReading,
        reason: esc.reason,
        priority: esc.priority || 'High',
        escalatedBy: state.doctor.name,
        escalatedTo: esc.escalatedTo || 'Specialist On-Call',
        clinicalInstructions: esc.clinicalInstructions || '',
        additionalNotes: esc.additionalNotes || '',
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        status: 'Active',
        resolutionNotes: ''
      };
      record.escalations.unshift(newEsc);

      addEscalation({
        patientId: patientId,
        patientName: record.patientName,
        reason: newEsc.reason,
        priority: newEsc.priority,
        escalatedTo: newEsc.escalatedTo,
        clinicalInstructions: newEsc.clinicalInstructions
      });

      notify('rpm-updated', record);
      return newEsc;
    }
    return null;
  }

  function resolveRpmAlert(patientId, alertId, note) {
    const record = getRemoteMonitoring().find(r => r.patientId === patientId);
    if (record && record.alerts) {
      const a = record.alerts.find(x => x.id === alertId);
      if (a) {
        a.resolved = true;
        a.status = 'Resolved';
        a.resolutionNote = note || 'Resolved per physician review.';
      }
    }
    resolveAlert(alertId, note);
    notify('rpm-updated', record);
    return true;
  }

  function acknowledgeRpmAlert(patientId, alertId) {
    const record = getRemoteMonitoring().find(r => r.patientId === patientId);
    if (record && record.alerts) {
      const a = record.alerts.find(x => x.id === alertId);
      if (a) {
        a.acknowledged = true;
        a.status = 'Acknowledged';
      }
    }
    acknowledgeAlert(alertId);
    notify('rpm-updated', record);
    return true;
  }

  // Clinical Alerts & Escalation Workflow
  function getAlerts() {
    return currentData().alerts || [];
  }

  function getCriticalAlert() {
    const alerts = getAlerts();
    return alerts.find(a => a.severity === 'Critical' && !a.resolved && !a.acknowledged) || null;
  }

  function acknowledgeAlert(alertId) {
    const alert = getAlerts().find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      addAuditLog({
        user: state.doctor.name,
        action: 'Acknowledged Critical Clinical Alert',
        module: 'Clinical Alerts',
        record: `${alert.id} (${alert.patientName})`,
        status: 'Success',
        details: `Alert acknowledged for ${alert.patientName}: ${alert.type}.`
      });
      notify('alerts-updated', alert);
      return true;
    }
    return false;
  }

  function resolveAlert(alertId, resolutionNote) {
    const alert = getAlerts().find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      alert.acknowledged = true;
      alert.resolutionNote = resolutionNote || 'Clinical alert addressed per physician protocol.';
      addAuditLog({
        user: state.doctor.name,
        action: 'Resolved Clinical Alert',
        module: 'Clinical Alerts',
        record: `${alert.id} (${alert.patientName})`,
        status: 'Success',
        details: `Resolution note: ${alert.resolutionNote}`
      });
      notify('alerts-updated', alert);
      return true;
    }
    return false;
  }

  function getEscalations() {
    return currentData().escalations || [];
  }

  function addEscalation(esc) {
    esc.id = 'ESC-' + Math.floor(100 + Math.random() * 900);
    esc.date = new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
    esc.timestamp = esc.date;
    esc.status = 'Escalated';
    esc.escalatedBy = esc.escalatedBy || (state.doctor && state.doctor.name ? state.doctor.name : 'Dr. Sarah Bennett, MD');
    esc.assignedRecipient = esc.escalatedTo || esc.recipient;
    esc.recipient = esc.assignedRecipient;
    esc.escalatedTo = esc.assignedRecipient;
    esc.alertType = esc.alertType || esc.type || esc.reason || 'High Risk Review';
    esc.timeline = [
      { time: esc.date, event: 'Escalation Created', note: `Escalated to ${esc.escalatedTo}. Priority: ${esc.priority}. Reason: ${esc.reason}` }
    ];

    currentData().escalations.unshift(esc);

    // Also inject corresponding alert and task to maintain cross-module synchronization
    currentData().alerts.unshift({
      id: 'ALT-' + Math.floor(100 + Math.random() * 900),
      patientId: esc.patientId,
      patientName: esc.patientName,
      mrn: esc.patientMrn,
      severity: esc.priority === 'Critical' ? 'Critical' : (esc.priority === 'Urgent' ? 'High' : 'Medium'),
      type: 'Clinical Escalation: ' + (esc.escalationType || esc.reason || 'High Risk Review'),
      description: `[${esc.priority}] Escalated to ${esc.escalatedTo}: ${esc.reason}. Notes: ${esc.clinicalNotes || esc.clinicalInstructions || 'Clinical attention requested.'}`,
      time: 'Just now',
      assignedRecipient: esc.escalatedTo,
      status: 'Escalated',
      acknowledged: false,
      resolved: false,
      escalated: true,
      escalationId: esc.id
    });

    currentData().tasks.unshift({
      id: 'TSK-' + Math.floor(100 + Math.random() * 900),
      title: `Escalated [${esc.priority}]: ${esc.patientName} — ${esc.reason}`,
      description: `Clinical Escalation to ${esc.escalatedTo}: ${esc.reason}. Instructions: ${esc.clinicalNotes || esc.clinicalInstructions || 'Immediate clinical review requested.'}`,
      patientName: esc.patientName,
      patientId: esc.patientId,
      role: esc.role || esc.delegatedRole || 'Specialist',
      assignee: esc.escalatedTo,
      priority: esc.priority || 'High',
      dueDate: new Date().toISOString().split('T')[0],
      dueTime: 'Immediate / STAT',
      status: 'Escalated',
      notes: `${esc.reason}. Instructions: ${esc.clinicalNotes || esc.clinicalInstructions || 'Immediate clinical review requested.'}`
    });

    // Add priority notification
    currentData().notifications.unshift({
      id: 'NOTIF-' + Math.floor(100 + Math.random() * 900),
      type: 'Escalated Protocol',
      title: 'Escalation Submitted: ' + esc.patientName,
      message: `Escalated to ${esc.escalatedTo} (${esc.priority} Priority). Reason: ${esc.reason}`,
      time: 'Just now',
      read: false,
      priority: esc.priority === 'Critical' ? 'Critical' : 'High',
      link: 'clinical-alerts'
    });

    addAuditLog({
      user: (state.doctor && state.doctor.name) ? state.doctor.name : 'Dr. Sarah Bennett, MD',
      action: 'Submitted Clinical Escalation Protocol',
      module: 'Clinical Escalation',
      record: `${esc.id} (${esc.patientName})`,
      status: 'Success',
      details: `Escalated to ${esc.escalatedTo}. Priority: ${esc.priority}. Reason: ${esc.reason}`
    });

    notify('escalations-updated', esc);
    notify('alerts-updated');
    notify('tasks-updated');
    return esc;
  }

  function updateEscalation(id, updates) {
    const esc = getEscalations().find(e => e.id === id);
    if (esc) {
      Object.assign(esc, updates);
      if (updates.status) {
        esc.timeline = esc.timeline || [];
        esc.timeline.push({
          time: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
          event: 'Status Changed to ' + updates.status,
          note: updates.resolutionNotes || 'Updated by ' + state.doctor.name
        });
      }
      notify('escalations-updated', esc);
      return true;
    }
    return false;
  }

  // Consent Management
  function getConsentRecords() {
    return currentData().consentRecords || [];
  }

  function getAdditionalAccessRequests() {
    return currentData().additionalAccessRequests || [];
  }

  function getConsentRequests() {
    return currentData().consentRequests || [];
  }

  function getConsentRequestById(id) {
    return getConsentRequests().find(c => c.id === id) || null;
  }

  function sendConsentReminder(requestId) {
    const req = getConsentRequestById(requestId);
    if (req) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const dateStr = new Date().toISOString().split('T')[0];
      req.history = req.history || [];
      req.history.push({
        time: `${dateStr} ${timeStr}`,
        event: 'Consent Reminder Sent',
        note: `Electronic authorization notification transmitted to ${req.patientName} via SMS & Patient Portal.`
      });
      req.lastReminderSent = `${dateStr} ${timeStr}`;

      addAuditLog({
        user: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
        action: 'Transmitted Patient Consent Reminder',
        module: 'Consent Compliance',
        record: `${req.id} (${req.patientName})`,
        status: 'Sent',
        details: `Dispatched SMS/Portal electronic authorization reminder for ${req.consentType} (${req.requestedDataAccess}).`
      });

      currentData().notifications = currentData().notifications || [];
      currentData().notifications.unshift({
        id: 'NOTIF-' + Math.floor(100 + Math.random() * 900),
        type: 'Consent Reminder Delivered',
        title: 'Consent Reminder Transmitted',
        message: `Reminder sent to ${req.patientName} for ${req.consentType}.`,
        time: 'Just now',
        read: false,
        priority: 'Normal',
        link: 'appointments'
      });

      notify('consent-updated', req);
      return true;
    }
    return false;
  }

  function requestAdditionalConsentAccess({ patientId, categories, reason, validity, consultationType }) {
    const patient = getPatientById(patientId);
    if (!patient) return null;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = new Date().toISOString().split('T')[0];
    const catList = Array.isArray(categories) ? categories : [categories];
    const catString = catList.join(', ');

    const newId = 'CSR-' + Math.floor(510 + Math.random() * 480);
    const newReq = {
      id: newId,
      requestDate: `${dateStr} ${timeStr}`,
      patientId: patient.id,
      patientName: patient.name,
      mrn: patient.mrn || ('MRN-' + patient.id.replace('P-', '')),
      consultationType: consultationType || 'In-Person Consultation',
      consentType: 'Additional Data Access',
      requestedDataAccess: catString,
      categories: catList,
      consentStatus: 'Pending',
      requestedBy: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
      validity: validity || '90 Days',
      reason: reason || 'Clinical evaluation and continuity of multidisciplinary care.',
      history: [
        {
          time: `${dateStr} ${timeStr}`,
          event: 'Additional Access Request Dispatched',
          note: `Physician requested access to [${catString}]. Justification: ${reason}`
        }
      ],
      permissions: { ...(patient.permissions || {}) }
    };

    // Update patient permissions for requested categories to 'Pending'
    patient.permissions = patient.permissions || {};
    catList.forEach(cat => {
      const k = cat.toLowerCase().replace(/[^a-z]/g, '');
      if (k.includes('demo')) patient.permissions.demographics = 'Pending';
      else if (k.includes('med')) patient.permissions.medications = 'Pending';
      else if (k.includes('lab')) { patient.permissions.laboratoryReports = 'Pending'; patient.permissions.labs = 'Pending'; }
      else if (k.includes('imag')) patient.permissions.imagingReports = 'Pending';
      else if (k.includes('note')) { patient.permissions.clinicalNotes = 'Pending'; patient.permissions.notes = 'Pending'; }
      else if (k.includes('diag')) patient.permissions.diagnoses = 'Pending';
      else if (k.includes('plan') || k.includes('treat')) { patient.permissions.treatmentPlans = 'Pending'; patient.permissions.plans = 'Pending'; }
      else if (k.includes('bill') || k.includes('claim')) patient.permissions.billing = 'Pending';
    });
    newReq.permissions = { ...patient.permissions };

    currentData().consentRequests = currentData().consentRequests || [];
    currentData().consentRequests.unshift(newReq);

    // Also mirror to additionalAccessRequests so it shows in Consent Management module
    currentData().additionalAccessRequests = currentData().additionalAccessRequests || [];
    currentData().additionalAccessRequests.unshift({
      id: 'REQ-ACC-' + Math.floor(100 + Math.random() * 900),
      linkedConsentId: newReq.id,
      patientName: patient.name,
      patientId: patient.id,
      mrn: patient.mrn || ('MRN-' + patient.id.replace('P-', '')),
      category: catString,
      reason: reason,
      requestedBy: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
      requestDate: dateStr,
      accessDuration: validity || '90 Days',
      status: 'Pending'
    });

    addAuditLog({
      user: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
      action: 'Submitted Additional Data Access Request',
      module: 'Consent Management',
      record: `${newReq.id} (${patient.name})`,
      status: 'Pending',
      details: `Requested categories: ${catString}. Rationale: ${reason}`
    });

    currentData().notifications = currentData().notifications || [];
    currentData().notifications.unshift({
      id: 'NOTIF-' + Math.floor(100 + Math.random() * 900),
      type: 'Consent Request Dispatched',
      title: 'Consent Access Request Dispatched',
      message: `Additional data access request for ${patient.name} (${catString}) sent to patient portal.`,
      time: 'Just now',
      read: false,
      priority: 'Normal',
      link: 'appointments'
    });

    notify('consent-updated', newReq);
    return newReq;
  }

  function resendConsentRequest(requestId, updatedReason) {
    const req = getConsentRequestById(requestId);
    if (req) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const dateStr = new Date().toISOString().split('T')[0];
      req.consentStatus = 'Pending';
      req.rejectionReason = null;
      req.history = req.history || [];
      req.history.push({
        time: `${dateStr} ${timeStr}`,
        event: 'Consent Access Re-Requested',
        note: updatedReason || 'Physician re-submitted request with updated clinical justification.'
      });

      const p = getPatientById(req.patientId);
      if (p && p.permissions) {
        (req.categories || []).forEach(cat => {
          const k = cat.toLowerCase().replace(/[^a-z]/g, '');
          if (k.includes('lab')) { p.permissions.laboratoryReports = 'Pending'; p.permissions.labs = 'Pending'; }
          else if (k.includes('imag')) p.permissions.imagingReports = 'Pending';
          else if (k.includes('note')) { p.permissions.clinicalNotes = 'Pending'; p.permissions.notes = 'Pending'; }
          else if (k.includes('bill')) p.permissions.billing = 'Pending';
        });
        req.permissions = { ...p.permissions };
      }

      // Sync matching additionalAccessRequests
      const acc = getAdditionalAccessRequests().find(a => a.patientId === req.patientId || a.linkedConsentId === req.id);
      if (acc) {
        acc.status = 'Pending';
        acc.requestDate = dateStr;
      }

      addAuditLog({
        user: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
        action: 'Re-Submitted Patient Consent Request',
        module: 'Consent Compliance',
        record: `${req.id} (${req.patientName})`,
        status: 'Pending',
        details: `Re-requested access. Reason: ${updatedReason || 'Updated clinical justification'}`
      });

      notify('consent-updated', req);
      return true;
    }
    return false;
  }

  function requestAdditionalAccess(req) {
    req.id = 'REQ-ACC-' + Math.floor(100 + Math.random() * 900);
    req.requestDate = new Date().toISOString().split('T')[0];
    req.requestedBy = state.doctor.name;
    req.status = 'Pending';
    currentData().additionalAccessRequests.unshift(req);

    // Update patient permission category to Pending
    const p = getPatientById(req.patientId);
    if (p && p.permissions) {
      const catKey = req.category.toLowerCase().replace(/[^a-z]/g, '');
      if (p.permissions[catKey]) p.permissions[catKey] = 'Pending';
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Submitted Patient Data Access Request',
      module: 'Consent Management',
      record: `${req.id} (${req.patientName})`,
      status: 'Pending',
      details: `Requested access to ${req.category}. Reason: ${req.reason}`
    });

    notify('consent-updated', req);
    return req;
  }

  function simulateConsentResponse(requestId, isApproved) {
    const req = getAdditionalAccessRequests().find(r => r.id === requestId);
    if (req) {
      req.status = isApproved ? 'Approved' : 'Rejected';
      req.responseDate = new Date().toISOString().split('T')[0];
      req.responseNote = isApproved ? 'Patient electronic authorization granted via patient portal.' : 'Patient declined sharing for this specific category.';

      const p = getPatientById(req.patientId);
      if (p && p.permissions) {
        const catKey = req.category.toLowerCase().replace(/[^a-z]/g, '');
        p.permissions[catKey] = isApproved ? 'Approved' : 'Rejected';
        if (catKey.includes('lab')) { p.permissions.laboratoryReports = isApproved ? 'Approved' : 'Rejected'; p.permissions.labs = isApproved ? 'Approved' : 'Rejected'; }
        if (catKey.includes('imag')) p.permissions.imagingReports = isApproved ? 'Approved' : 'Rejected';
        if (catKey.includes('note')) { p.permissions.clinicalNotes = isApproved ? 'Approved' : 'Rejected'; p.permissions.notes = isApproved ? 'Approved' : 'Rejected'; }
        if (catKey.includes('bill')) p.permissions.billing = isApproved ? 'Approved' : 'Rejected';
      }

      // Synchronize matching consentRequests
      if (currentData().consentRequests) {
        const cReq = currentData().consentRequests.find(c => c.id === req.linkedConsentId || (c.patientId === req.patientId && c.consentType === 'Additional Data Access'));
        if (cReq) {
          cReq.consentStatus = isApproved ? 'Approved' : 'Rejected';
          cReq.responseDate = req.responseDate;
          if (!isApproved) cReq.rejectionReason = req.responseNote;
          cReq.history = cReq.history || [];
          cReq.history.push({
            time: `${req.responseDate} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            event: isApproved ? 'Patient Authorization Granted' : 'Patient Declined Access',
            note: req.responseNote
          });
          if (p) cReq.permissions = { ...p.permissions };
        }
      }

      // Add notification for doctor
      currentData().notifications.unshift({
        id: 'NOTIF-' + Math.floor(100 + Math.random() * 900),
        type: 'Consent Request Response',
        title: `Consent Request ${isApproved ? 'Approved' : 'Declined'}`,
        message: `${req.patientName} ${isApproved ? 'approved' : 'declined'} additional access to ${req.category}.`,
        time: 'Just now',
        read: false,
        priority: isApproved ? 'Normal' : 'High',
        link: 'consent-management'
      });

      addAuditLog({
        user: req.patientName + ' (Patient Auth)',
        action: isApproved ? 'Granted Data Access Permission' : 'Declined Data Access Permission',
        module: 'Consent Management',
        record: `${req.id} (${req.patientName})`,
        status: isApproved ? 'Success' : 'Declined',
        details: req.responseNote
      });

      notify('consent-updated', req);
      return true;
    }
    return false;
  }

  // Messages & Notifications
  function getMessages() {
    return currentData().messages || [];
  }

  function getConversationById(id) {
    return getMessages().find(c => c.id === id) || null;
  }

  function sendMessage(conversationId, text, attachment) {
    const conv = getConversationById(conversationId);
    if (conv) {
      const msg = {
        id: 'MSG-' + Math.floor(1000 + Math.random() * 9000),
        sender: 'doctor',
        senderName: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
        text: text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        attachment: attachment || null
      };
      conv.messages = conv.messages || conv.history || [];
      conv.history = conv.history || conv.messages || [];
      conv.messages.push(msg);
      if (conv.history !== conv.messages) conv.history.push(msg);
      conv.lastMessage = text;
      conv.lastMessageTime = msg.time;
      conv.timestamp = msg.time;
      notify('messages-updated', conv);
      return msg;
    }
    return null;
  }

  function createConversation(contact) {
    const rName = contact.recipientName || contact.name || 'Clinical Colleague';
    const rRole = contact.recipientRole || contact.role || 'Hospital Staff';
    const rCat = contact.category || 'All Recipients';
    const initText = contact.initialMessage || `Secure clinical thread initialized with ${rName}.`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newConv = {
      id: 'MSG-' + Math.floor(100 + Math.random() * 900),
      recipientName: rName,
      name: rName,
      recipientRole: rRole,
      role: rRole,
      category: rCat,
      avatar: contact.avatar || null,
      patientId: contact.patientId || null,
      type: contact.type || (rCat === 'Patients' ? 'patient' : 'team'),
      unread: false,
      timestamp: nowTime,
      lastMessageTime: nowTime,
      lastMessage: initText,
      history: [
        {
          id: 'MSG-INIT',
          sender: 'doctor',
          text: initText,
          time: nowTime
        }
      ],
      messages: [
        {
          id: 'MSG-INIT',
          sender: 'doctor',
          senderName: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
          text: initText,
          time: nowTime
        }
      ]
    };
    currentData().messages.unshift(newConv);
    notify('messages-updated', newConv);
    return newConv;
  }

  function getNotifications() {
    return currentData().notifications || [];
  }

  function markNotificationRead(id) {
    const list = getNotifications();
    const item = list.find(n => n.id === id);
    if (item) {
      item.read = true;
      notify('notifications-updated', item);
      return true;
    }
    return false;
  }

  function markAllNotificationsRead() {
    const list = getNotifications();
    list.forEach(n => { n.read = true; });
    notify('notifications-updated', list);
    return true;
  }

  function getPriorityAlerts() {
    const alerts = getAlerts();
    return Array.isArray(alerts) ? alerts.filter(a => (a.severity === 'Critical' || a.priority === 'High' || a.priority === 'Critical') && !a.resolved) : [];
  }

  // Audit Logs
  function getAuditLogs() {
    return currentData().activities || [];
  }

  function addAuditLog(entry) {
    entry.id = 'AUD-' + Math.floor(1000 + Math.random() * 9000);
    entry.timestamp = new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'medium' });
    entry.ipAddress = '10.240.18.94 (Institutional Workstation)';
    currentData().activities.unshift(entry);
    if (currentData().activities.length > 80) currentData().activities.pop();
  }

  // Support Tickets
  function getSupportTickets() {
    return state.supportTickets;
  }

  function submitSupportTicket(ticket) {
    ticket.id = 'TKT-' + Math.floor(1000 + Math.random() * 9000);
    ticket.date = new Date().toISOString().split('T')[0];
    ticket.status = 'Open';
    state.supportTickets.unshift(ticket);
    addAuditLog({
      user: state.doctor.name,
      action: 'Submitted IT Support Requisition',
      module: 'Support Desk',
      record: ticket.id,
      status: 'Success',
      details: ticket.subject
    });
    notify('support-updated', ticket);
    return ticket;
  }

  // Settings & Alert Configuration
  function getSettings() {
    return state.settings;
  }

  function saveSettings(newSettings) {
    state.settings = Object.assign({}, state.settings, newSettings);
    addAuditLog({
      user: state.doctor.name,
      action: 'Updated Workstation Clinical Preferences',
      module: 'Settings & Governance',
      record: 'Workspace Preferences',
      status: 'Success',
      details: 'Workstation display, time format, and notification channels updated.'
    });
    notify('settings-updated', state.settings);
    return state.settings;
  }

  function getAlertConfig() {
    if (!state.alertConfig) {
      state.alertConfig = {
        priorityThreshold: 'High',
        escalationLevels: [
          { level: 1, trigger: 'Immediate (0-5 min)', action: 'Push Notification & SMS to Personal Physician Device', status: 'Enabled' },
          { level: 2, trigger: 'Unacknowledged at 15 min', action: 'Automated Voice Dispatch Call & Hospital Desk Pager', status: 'Enabled' },
          { level: 3, trigger: 'Unacknowledged at 30 min', action: 'Escalation to Cross-Covering On-Call Attending Physician', status: 'Enabled' }
        ],
        notificationRules: {
          criticalLabs: true,
          abnormalTelemetry: true,
          urgentReferrals: true,
          carePlanEscalations: true,
          routineDigest: false
        },
        responseTimeLimits: {
          critical: '15 minutes',
          urgent: '60 minutes',
          routine: '24 hours'
        },
        alertStatus: 'Active Surveillance Monitored',
        lastUpdated: '2026-11-20 08:00 AM'
      };
    }
    return state.alertConfig;
  }

  function saveAlertConfig(newConfig) {
    state.alertConfig = Object.assign({}, getAlertConfig(), newConfig);
    addAuditLog({
      user: state.doctor.name,
      action: 'Updated Independent Professional Alert Policy',
      module: 'Settings & Governance',
      record: 'DOC-35 Alert Configuration',
      status: 'Success',
      details: 'Physician alert escalation levels and response limits reconfigured.'
    });
    notify('alert-config-updated', state.alertConfig);
    return state.alertConfig;
  }

  // Consultations
  function getConsultations() {
    return currentData().consultations || [];
  }

  function getConsultationById(id) {
    return getConsultations().find(c => c.id === id) || null;
  }

  function addConsultation(consultation) {
    consultation.id = 'CNS-' + Math.floor(1000 + Math.random() * 9000);
    consultation.date = consultation.date || new Date().toISOString().split('T')[0];
    consultation.time = consultation.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    consultation.status = consultation.status || 'Completed';
    currentData().consultations.unshift(consultation);

    // Update patient consultation records and medical history
    const p = getPatientById(consultation.patientId);
    if (p) {
      if (consultation.soap && consultation.soap.assessment) {
        if (!p.conditions.includes(consultation.soap.assessment)) {
          p.conditions.unshift(consultation.soap.assessment);
        }
      }
      p.consultationHistory = p.consultationHistory || [];
      p.consultationHistory.unshift({
        id: consultation.id,
        date: consultation.date,
        type: consultation.type || 'In-Person',
        chiefComplaint: consultation.chiefComplaint,
        diagnosis: consultation.soap ? consultation.soap.assessment : 'Clinical assessment documented.',
        plan: consultation.soap ? consultation.soap.plan : 'Treatment initiated.'
      });
      // Add progress note
      addProgressNote(p.id, {
        date: consultation.date + ' ' + consultation.time,
        author: state.doctor.name,
        condition: 'Under Care',
        response: 'Consultation encounter completed.',
        symptoms: consultation.chiefComplaint,
        observations: consultation.soap ? consultation.soap.objective : 'Physical exam completed.'
      });
    }

    addAuditLog({
      user: state.doctor.name,
      action: 'Documented Patient SOAP Consultation',
      module: 'Consultations',
      record: `${consultation.id} (${consultation.patientName})`,
      status: 'Success',
      details: `Completed ${consultation.type || 'clinical'} consultation for ${consultation.patientName}.`
    });

    notify('consultations-updated', consultation);
    return consultation;
  }

  function updateConsultation(id, updates) {
    if (typeof id === 'object' && id !== null && id.id) {
      updates = id;
      id = updates.id;
    }
    const consultation = getConsultationById(id);
    if (consultation) {
      Object.assign(consultation, updates);
      notify('consultations-updated', consultation);
      return true;
    }
    return false;
  }

  function addConsultationAddendum(id, addendum) {
    const consultation = getConsultationById(id);
    if (consultation) {
      consultation.addenda = consultation.addenda || [];
      const entry = {
        id: 'ADD-' + Date.now().toString().slice(-4),
        date: addendum.date || new Date().toISOString().split('T')[0],
        time: addendum.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        author: addendum.author || (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
        text: addendum.text || addendum.note || '',
        reason: addendum.reason || 'Clinical clarification / supplementary findings'
      };
      consultation.addenda.push(entry);

      addAuditLog({
        user: (state.doctor && state.doctor.name) || 'Dr. Sarah Bennett, MD',
        action: 'Added Signed Clinical Addendum',
        module: 'Consultations & Encounters',
        record: `${consultation.id} (${consultation.patientName})`,
        status: 'Success',
        details: `Addendum note appended to finalized encounter ${consultation.id}.`
      });

      notify('consultations-updated', consultation);
      return entry;
    }
    return null;
  }

  // Summary Metrics (10 metrics for Dashboard)
  function getSummaryMetrics() {
    const apts = getAppointments();
    const alerts = getAlerts();
    const labs = getLabOrders();
    const imaging = getImagingReports();
    const tasks = getTasks();
    const rx = getPrescriptions();
    const cp = getCarePlans();
    const programs = getCarePrograms();
    const followUps = getFollowUps();
    const patients = getPatients();
    const rpm = getRemoteMonitoring();
    const escalations = getEscalations();
    const rxRequests = getPrescriptionRequests();

    const pendingConsultationRequests = apts.filter(a =>
      a.encounterStatus === 'Pending' || a.encounterStatus === 'Pending Review' || a.checkInStatus === 'Pending'
    ).length;

    const escalatedTasksCount = tasks.filter(t => t.status === 'Escalated').length +
      escalations.filter(e => e.status !== 'Resolved').length;

    const rpmAlertsCount = rpm.filter(r => r.status === 'Needs Review' || (r.alertFlag && r.status !== 'Reviewed')).length;

    return {
      todayAppointments: apts.length,
      criticalAlerts: alerts.filter(a => a.severity === 'Critical' && !a.resolved).length,
      readyDiagnostics: labs.filter(l => l.status === 'Results Ready').length + imaging.length,
      pendingTasks: tasks.filter(t => t.status !== 'Completed').length,
      carePrograms: programs.filter(p => p.status === 'Active').length,
      upcomingFollowUps: followUps.filter(f => f.status === 'Scheduled').length,
      recentPatients: Math.min(patients.length, 5),
      rpmAlerts: rpmAlertsCount,
      escalatedTasks: escalatedTasksCount,
      pendingConsultationRequests: pendingConsultationRequests,
      pendingPrescriptionRequests: rxRequests.filter(r => r.status === 'Pending Review').length,
      unreadMessages: (currentData().messages || []).filter(m => m.unread).length
    };
  }

  // Global Search across All Authorized Records
  function searchGlobal(query) {
    if (!query || query.trim().length < 2) return [];
    const q = query.toLowerCase().trim();
    const results = [];

    // Patients
    getPatients().forEach(p => {
      if (p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || (p.mrn && p.mrn.toLowerCase().includes(q)) || p.conditions.some(c => c.toLowerCase().includes(q))) {
        results.push({
          type: 'Patient',
          title: p.name,
          subtitle: `${p.id} · ${p.mrn} · ${p.age}y ${p.gender} · ${p.conditions[0]}`,
          route: `patients/chart?id=${p.id}`
        });
      }
    });

    // Appointments
    getAppointments().forEach(a => {
      if (a.patientName.toLowerCase().includes(q) || a.reason.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || (a.mrn && a.mrn.toLowerCase().includes(q))) {
        results.push({
          type: 'Appointment',
          title: `${a.patientName} — ${a.time}`,
          subtitle: `${a.type} · ${a.reason}`,
          route: `appointments`
        });
      }
    });

    // Consultations
    getConsultations().forEach(c => {
      if (c.patientName.toLowerCase().includes(q) || (c.chiefComplaint && c.chiefComplaint.toLowerCase().includes(q)) || c.id.toLowerCase().includes(q)) {
        results.push({
          type: 'Consultation',
          title: `${c.patientName} — Consultation`,
          subtitle: `${c.date} · ${c.chiefComplaint}`,
          route: `patients/chart?id=${c.patientId}&tab=consultations`
        });
      }
    });

    // Prescriptions
    getPrescriptions().forEach(r => {
      if (r.patientName.toLowerCase().includes(q) || r.rxCode.toLowerCase().includes(q) || r.medications.some(m => m.name.toLowerCase().includes(q))) {
        results.push({
          type: 'Prescription',
          title: `${r.patientName} — ${r.medications[0] ? r.medications[0].name : 'e-Prescription'}`,
          subtitle: `${r.rxCode} · ${r.status}`,
          route: `prescriptions`
        });
      }
    });

    // Diagnostic Orders
    getLabOrders().forEach(l => {
      if (l.patientName.toLowerCase().includes(q) || l.testName.toLowerCase().includes(q) || l.id.toLowerCase().includes(q)) {
        results.push({
          type: 'Diagnostic Lab',
          title: `${l.patientName} — ${l.testName}`,
          subtitle: `${l.id} · ${l.status}`,
          route: `diagnostic-orders`
        });
      }
    });

    // Imaging Reports
    getImagingReports().forEach(i => {
      if (i.patientName.toLowerCase().includes(q) || i.modality.toLowerCase().includes(q) || i.id.toLowerCase().includes(q)) {
        results.push({
          type: 'Diagnostic Imaging',
          title: `${i.patientName} — ${i.modality}`,
          subtitle: `${i.id} · ${i.status}`,
          route: `diagnostic-orders`
        });
      }
    });

    // Care Plans
    getCarePlans().forEach(c => {
      if (c.patientName.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)) {
        results.push({
          type: 'Care Plan',
          title: `${c.patientName} — ${c.title}`,
          subtitle: `${c.id} · Progress: ${c.progress}%`,
          route: `care-management`
        });
      }
    });

    // Care Programs
    getCarePrograms().forEach(p => {
      if (p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) {
        results.push({
          type: 'Care Program',
          title: p.name,
          subtitle: `${p.id} · Enrolled: ${p.enrolledCount} Patients`,
          route: `care-management`
        });
      }
    });

    // Tasks
    getTasks().forEach(t => {
      if (t.title.toLowerCase().includes(q) || t.assignee.toLowerCase().includes(q) || (t.patientName && t.patientName.toLowerCase().includes(q))) {
        results.push({
          type: 'Task',
          title: t.title,
          subtitle: `${t.id} · Assignee: ${t.assignee} · Priority: ${t.priority}`,
          route: `tasks-referrals`
        });
      }
    });

    // Clinical Alerts
    getAlerts().forEach(al => {
      if (al.patientName.toLowerCase().includes(q) || al.type.toLowerCase().includes(q) || al.description.toLowerCase().includes(q)) {
        results.push({
          type: 'Clinical Alert',
          title: `${al.severity.toUpperCase()}: ${al.type}`,
          subtitle: `${al.patientName} (${al.patientId}) · ${al.description}`,
          route: `clinical-alerts`
        });
      }
    });

    // Consent Records
    getConsentRecords().forEach(cn => {
      if (cn.patientName.toLowerCase().includes(q) || cn.patientId.toLowerCase().includes(q) || (cn.mrn && cn.mrn.toLowerCase().includes(q))) {
        results.push({
          type: 'Consent',
          title: `${cn.patientName} — Consent`,
          subtitle: `${cn.id} · ${cn.consentType} · ${cn.consentStatus}`,
          route: `consent-management`
        });
      }
    });

    return results.slice(0, 12);
  }

  // Initialize on script load
  initStore();

  return {
    initStore,
    isAuthenticated,
    setAuthenticated,
    isDoctorOnboarded,
    isSidebarCollapsed,
    setSidebarCollapsed,
    getActiveFacility,
    getActiveFacilityId,
    setFacility,
    getDoctorProfile,
    updateDoctorProfile,
    registerDoctor,
    completeOnboarding,
    uploadDoctorDocument,
    removeDoctorDocument,
    getPatients,
    getPatientById,
    togglePatientFavorite,
    getFavoritePatients,
    savePatientVitals,
    getProgressNotes,
    addProgressNote,
    getPatientDocuments,
    getAllDocuments,
    addPatientDocument,
    deletePatientDocument,
    getAppointments,
    addAppointment,
    acceptAppointment,
    rejectAppointment,
    rescheduleAppointment,
    cancelAppointment,
    updateAppointmentStatus,
    getConsultations,
    getConsultationById,
    addConsultation,
    updateConsultation,
    addConsultationAddendum,
    getPrescriptionRequests,
    approvePrescriptionRequest,
    declinePrescriptionRequest,
    getPrescriptions,
    getPrescriptionById,
    addPrescription,
    cancelAndReissuePrescription,
    discontinuePrescriptionTherapy,
    getLabOrders,
    getImagingReports,
    addDiagnosticOrder,
    reviewLabOrder,
    addDiagnosticEscalation,
    getCarePlans,
    getCarePlanById,
    addCarePlan,
    updateCarePlan,
    reviewCarePlan,
    closeCarePlan,
    getCarePrograms,
    getCareProgramById,
    addCareProgram,
    updateCareProgram,
    reviewCareProgram,
    enrollPatientsInProgram,
    getFollowUps,
    addFollowUp,
    updateFollowUp,
    completeFollowUp,
    getTasks,
    addTask,
    updateTaskStatus,
    getReferrals,
    addReferral,
    getTelemedicine,
    getTelemedicineById,
    updateTelemedicineStatus,
    getDoctorOnlineStatus,
    setDoctorOnlineStatus,
    getRemoteMonitoring,
    reviewRemoteMonitoring,
    addRpmNote,
    addRpmFollowUp,
    addRpmEscalation,
    resolveRpmAlert,
    acknowledgeRpmAlert,
    getMessages,
    getConversationById,
    sendMessage,
    createConversation,
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    getPriorityAlerts,
    getAlerts,
    getCriticalAlert,
    acknowledgeAlert,
    resolveAlert,
    getEscalations,
    addEscalation,
    updateEscalation,
    getConsentRecords,
    getConsentRequests,
    getConsentRequestById,
    sendConsentReminder,
    requestAdditionalConsentAccess,
    resendConsentRequest,
    getAdditionalAccessRequests,
    requestAdditionalAccess,
    simulateConsentResponse,
    getAuditLogs,
    addAuditLog,
    getSupportTickets,
    submitSupportTicket,
    getSettings,
    saveSettings,
    getAlertConfig,
    saveAlertConfig,
    getSummaryMetrics,
    searchGlobal,
    subscribe
  };
})();
