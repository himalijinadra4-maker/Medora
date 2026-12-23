/**
 * DATA.JS — MOCK CLINICAL DATA & LOCALSTORAGE DATASTORE (v4)
 * Nurse Portal — Hospital Management System
 */

const DEFAULT_PORTAL_DATA = {
  hospitals: [
    { id: "hosp-1", name: "City General Hospital", city: "Metro City", wards: ["General Medicine", "Cardiology", "Orthopedics", "ICU", "Post-Op Ward"] }
  ],

  doctors: [
    { id: "DOC-01", name: "Dr. Rajesh Mehta", spec: "Senior Consultant - General Medicine", dept: "General Medicine", phone: "+1 (555) 019-2831" },
    { id: "DOC-02", name: "Dr. Sneha Shah", spec: "Interventional Cardiologist", dept: "Cardiology", phone: "+1 (555) 019-4822" },
    { id: "DOC-03", name: "Dr. Anita Patel", spec: "Internal Medicine Specialist", dept: "General Medicine", phone: "+1 (555) 019-7819" },
    { id: "DOC-04", name: "Dr. Vikram Joshi", spec: "Senior Orthopedic Surgeon", dept: "Orthopedics", phone: "+1 (555) 019-3320" }
  ],

  nurseProfile: {
    id: "NUR-1024",
    name: "Sarah Johnson",
    title: "Registered Nurse (RN)",
    department: "General Medicine & Ward 2",
    qualifications: "B.Sc. Nursing, RN, ACLS Certified",
    licenseNo: "RN-8942-NY (Active)",
    licenseExpiry: "2028-08-31",
    licenseStatus: "Verified",
    medoraStatus: "Active Specialist",
    email: "s.johnson@medora.health",
    phone: "+1 (555) 012-9844",
    affiliatedHospitals: ["City General Hospital"],
    currentShift: "Day Shift (07:00 – 15:30)",
    shiftStatus: "Active",
    shiftStart: "07:00 AM",
    shiftEnd: "03:30 PM",
    emergencyContact: "+1 (555) 911-0022"
  },

  // 15 Patients (12 active assigned for default hospital view, 9 in live queue, 4 vitals pending)
  patients: [
    {
      id: "PT-1001",
      hospital: "City General Hospital",
      name: "Rahul Sharma",
      age: 48,
      gender: "Male",
      bloodGroup: "B+",
      department: "General Medicine",
      ward: "Ward 2 (Male)",
      room: "204-A",
      assignedDoctorId: "DOC-01",
      assignedDoctor: "Dr. Rajesh Mehta",
      status: "Waiting",
      queueNo: "Q-01",
      appointmentTime: "08:30 AM",
      admissionDate: "2026-11-18",
      primaryDiagnosis: "Essential Hypertension & Type 2 Diabetes",
      allergies: ["Penicillin", "Sulfa drugs"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: true,
      lastVitals: { bp: "168/102", pulse: 88, temp: 98.6, spo2: 97, resp: 18, glucose: 178, time: "2 hours ago" },
      medicalHistory: "Diagnosed with Type 2 Diabetes 6 years ago. Chronic essential hypertension. No surgical history.",
      currentMedications: ["Amlodipine 5mg OD", "Metformin 500mg BD", "Atorvastatin 20mg HS"],
      careProgram: "Cardiometabolic Care Program"
    },
    {
      id: "PT-1002",
      hospital: "City General Hospital",
      name: "Priya Patel",
      age: 34,
      gender: "Female",
      bloodGroup: "O+",
      department: "Cardiology",
      ward: "Cardiac Ward",
      room: "105-B",
      assignedDoctorId: "DOC-02",
      assignedDoctor: "Dr. Sneha Shah",
      status: "Vitals Pending",
      queueNo: "Q-02",
      appointmentTime: "09:00 AM",
      admissionDate: "2026-11-19",
      primaryDiagnosis: "Post-MI Recovery / Sinus Tachycardia",
      allergies: ["Aspirin (Bronchospasm)", "NSAIDs"],
      consentRestricted: true,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: true,
      lastVitals: { bp: "138/86", pulse: 104, temp: 99.1, spo2: 92, resp: 22, glucose: 110, time: "3 hours ago" },
      medicalHistory: "Non-ST Elevation Myocardial Infarction managed with PCI stent 2 months ago. Persistent sinus tachycardia.",
      currentMedications: ["Metoprolol Succinate 50mg OD", "Clopidogrel 75mg OD", "Ramipril 2.5mg OD"],
      careProgram: "Cardiac Rehabilitation Program"
    },
    {
      id: "PT-1003",
      hospital: "City General Hospital",
      name: "Amit Shah",
      age: 62,
      gender: "Male",
      bloodGroup: "A+",
      department: "General Medicine",
      ward: "Ward 3 (Pulmonary)",
      room: "301-A",
      assignedDoctorId: "DOC-03",
      assignedDoctor: "Dr. Anita Patel",
      status: "Ready",
      queueNo: "Q-03",
      appointmentTime: "09:30 AM",
      admissionDate: "2026-11-17",
      primaryDiagnosis: "COPD Exacerbation & Bronchospasm",
      allergies: ["None Known"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: false,
      lastVitals: { bp: "128/82", pulse: 78, temp: 98.4, spo2: 95, resp: 19, glucose: 104, time: "1 hour ago" },
      medicalHistory: "30 pack-year smoking history. Baseline FEV1 62%. Admitted for acute infectious bronchitis.",
      currentMedications: ["Ipratropium/Salbutamol Neb", "Budesonide Inhaler", "Azithromycin 500mg OD"],
      careProgram: "Chronic Respiratory Pathway"
    },
    {
      id: "PT-1004",
      hospital: "City General Hospital",
      name: "Neha Mehta",
      age: 29,
      gender: "Female",
      bloodGroup: "AB+",
      department: "Orthopedics",
      ward: "Post-Op Ward",
      room: "202-B",
      assignedDoctorId: "DOC-04",
      assignedDoctor: "Dr. Vikram Joshi",
      status: "In Consultation",
      queueNo: "Q-04",
      appointmentTime: "10:00 AM",
      admissionDate: "2026-11-19",
      primaryDiagnosis: "Post-Op Right Tibia ORIF / Pain Management",
      allergies: ["Codeine (Nausea/Vomiting)"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: false,
      lastVitals: { bp: "118/74", pulse: 82, temp: 98.8, spo2: 99, resp: 16, glucose: 94, time: "4 hours ago" },
      medicalHistory: "Sports injury resulting in closed displaced right tibial plateau fracture. ORIF performed yesterday.",
      currentMedications: ["Enoxaparin 40mg SubQ", "Tramadol 50mg PRN", "Paracetamol 1g QDS"],
      careProgram: "Surgical Recovery Pathway"
    },
    {
      id: "PT-1005",
      hospital: "City General Hospital",
      name: "Kavita Desai",
      age: 55,
      gender: "Female",
      bloodGroup: "B+",
      department: "General Medicine",
      ward: "Ward 2 (Female)",
      room: "208-A",
      assignedDoctorId: "DOC-01",
      assignedDoctor: "Dr. Rajesh Mehta",
      status: "Waiting",
      queueNo: "Q-05",
      appointmentTime: "10:30 AM",
      admissionDate: "2026-11-16",
      primaryDiagnosis: "Bronchial Asthma & Allergic Rhinitis",
      allergies: ["Latex", "Iodine Contrast"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: true,
      lastVitals: { bp: "124/78", pulse: 84, temp: 98.5, spo2: 94, resp: 20, glucose: 112, time: "3 hours ago" },
      medicalHistory: "Adult-onset persistent asthma. Previous ICU admission 3 years ago for status asthmaticus.",
      currentMedications: ["Salmeterol/Fluticasone Inhaler", "Montelukast 10mg HS"],
      careProgram: "Chronic Respiratory Pathway"
    },
    {
      id: "PT-1006",
      hospital: "City General Hospital",
      name: "Arjun Mehta",
      age: 41,
      gender: "Male",
      bloodGroup: "O+",
      department: "Orthopedics",
      ward: "Surgical Ward",
      room: "203-A",
      assignedDoctorId: "DOC-04",
      assignedDoctor: "Dr. Vikram Joshi",
      status: "Waiting",
      queueNo: "Q-06",
      appointmentTime: "11:00 AM",
      admissionDate: "2026-11-18",
      primaryDiagnosis: "Post-Traumatic Wound Debridement & Cellulitis",
      allergies: ["Cephalosporins"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: false,
      lastVitals: { bp: "130/84", pulse: 86, temp: 100.2, spo2: 98, resp: 17, glucose: 124, time: "2 hours ago" },
      medicalHistory: "Laceration sustained during factory machinery maintenance. Secondary soft tissue bacterial cellulitis.",
      currentMedications: ["Clindamycin 600mg IV Q8H", "Ibuprofen 400mg TDS"],
      careProgram: "Wound Care Pathway"
    },
    {
      id: "PT-1007",
      hospital: "City General Hospital",
      name: "Riya Shah",
      age: 51,
      gender: "Female",
      bloodGroup: "A-",
      department: "Cardiology",
      ward: "Cardiac Ward",
      room: "109-A",
      assignedDoctorId: "DOC-02",
      assignedDoctor: "Dr. Sneha Shah",
      status: "Waiting",
      queueNo: "Q-07",
      appointmentTime: "11:30 AM",
      admissionDate: "2026-11-19",
      primaryDiagnosis: "TIA Recovery & Hypercholesterolemia",
      allergies: ["Statins (Mild Myalgia)"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: true,
      lastVitals: { bp: "142/90", pulse: 74, temp: 98.4, spo2: 98, resp: 16, glucose: 106, time: "4 hours ago" },
      medicalHistory: "Transient ischemic attack with transient right hand weakness. Carotid ultrasound shows 35% stenosis.",
      currentMedications: ["Clopidogrel 75mg OD", "Rosuvastatin 10mg OD", "Perindopril 4mg OD"],
      careProgram: "Cardiovascular Prevention Program"
    },
    {
      id: "PT-1008",
      hospital: "City General Hospital",
      name: "Mehul Patel",
      age: 68,
      gender: "Male",
      bloodGroup: "B+",
      department: "Orthopedics",
      ward: "Rehab Unit",
      room: "305-B",
      assignedDoctorId: "DOC-04",
      assignedDoctor: "Dr. Vikram Joshi",
      status: "Waiting",
      queueNo: "Q-08",
      appointmentTime: "01:00 PM",
      admissionDate: "2026-11-15",
      primaryDiagnosis: "Total Hip Arthroplasty Mobility Rehab",
      allergies: ["Morphine"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: false,
      lastVitals: { bp: "126/80", pulse: 72, temp: 98.6, spo2: 97, resp: 15, glucose: 118, time: "2 hours ago" },
      medicalHistory: "Severe primary osteoarthritis of left hip. Elective left total hip replacement on Post-Op Day 5.",
      currentMedications: ["Enoxaparin 40mg SubQ", "Paracetamol 1g TDS", "Calcium + Vitamin D3"],
      careProgram: "Mobility & Joint Rehab"
    },
    {
      id: "PT-1009",
      hospital: "City General Hospital",
      name: "Sunita Verma",
      age: 44,
      gender: "Female",
      bloodGroup: "O+",
      department: "General Medicine",
      ward: "Ward 2 (Female)",
      room: "210-B",
      assignedDoctorId: "DOC-01",
      assignedDoctor: "Dr. Rajesh Mehta",
      status: "Waiting",
      queueNo: "Q-09",
      appointmentTime: "01:30 PM",
      admissionDate: "2026-11-18",
      primaryDiagnosis: "Severe Iron Deficiency Anemia & Fatigue",
      allergies: ["None Known"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: false,
      lastVitals: { bp: "106/66", pulse: 92, temp: 98.2, spo2: 99, resp: 16, glucose: 88, time: "3 hours ago" },
      medicalHistory: "Hemoglobin 7.2 g/dL on admission. Ferric carboxymaltose IV infusion administered yesterday.",
      currentMedications: ["Oral Ferrous Ascorbate", "Folic Acid 5mg OD"],
      careProgram: "Hematology Care Pathway"
    },
    {
      id: "PT-1010",
      hospital: "City General Hospital",
      name: "Vikram Malhotra",
      age: 58,
      gender: "Male",
      bloodGroup: "A+",
      department: "Cardiology",
      ward: "Cardiac Ward",
      room: "112-A",
      assignedDoctorId: "DOC-02",
      assignedDoctor: "Dr. Sneha Shah",
      status: "In Consultation",
      queueNo: "Q-10",
      appointmentTime: "02:00 PM",
      admissionDate: "2026-11-19",
      primaryDiagnosis: "Atrial Fibrillation with Rapid Ventricular Response",
      allergies: ["Sulfa drugs"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: false,
      lastVitals: { bp: "132/88", pulse: 96, temp: 98.7, spo2: 97, resp: 18, glucose: 130, time: "1 hour ago" },
      medicalHistory: "Paroxysmal atrial fibrillation for 4 years. Rate controlled on Diltiazem and Apixaban anticoagulation.",
      currentMedications: ["Diltiazem 60mg TDS", "Apixaban 5mg BD"],
      careProgram: "Cardiometabolic Care Program"
    },
    {
      id: "PT-1011",
      hospital: "City General Hospital",
      name: "Ananya Sen",
      age: 27,
      gender: "Female",
      bloodGroup: "B-",
      department: "General Medicine",
      ward: "Ward 3",
      room: "304-B",
      assignedDoctorId: "DOC-03",
      assignedDoctor: "Dr. Anita Patel",
      status: "Completed",
      queueNo: "Q-11",
      appointmentTime: "02:30 PM",
      admissionDate: "2026-11-18",
      primaryDiagnosis: "Dengue Fever with Thrombocytopenia",
      allergies: ["None Known"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: false,
      lastVitals: { bp: "114/72", pulse: 80, temp: 99.4, spo2: 98, resp: 16, glucose: 96, time: "4 hours ago" },
      medicalHistory: "Platelets stabilizing at 95,000/mcL. Adequate oral hydration, vitals stable.",
      currentMedications: ["Paracetamol 650mg SOS", "IV Fluids 0.9% Normal Saline"],
      careProgram: "Infectious Disease Monitoring"
    },
    {
      id: "PT-1012",
      hospital: "City General Hospital",
      name: "Rajesh Gupta",
      age: 53,
      gender: "Male",
      bloodGroup: "AB-",
      department: "General Medicine",
      ward: "Ward 2 (Male)",
      room: "206-A",
      assignedDoctorId: "DOC-01",
      assignedDoctor: "Dr. Rajesh Mehta",
      status: "Completed",
      queueNo: "Q-12",
      appointmentTime: "03:00 PM",
      admissionDate: "2026-11-17",
      primaryDiagnosis: "Acute Peptic Ulcer Disease & Gastritis",
      allergies: ["NSAIDs", "Aspirin"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: false,
      wearableConnected: false,
      vitalsPending: false,
      lastVitals: { bp: "122/76", pulse: 74, temp: 98.4, spo2: 99, resp: 16, glucose: 102, time: "5 hours ago" },
      medicalHistory: "Upper endoscopy confirmed clean base antral ulcer. H. pylori eradication therapy started.",
      currentMedications: ["Pantoprazole 40mg BD", "Amoxicillin 1g BD", "Clarithromycin 500mg BD"],
      careProgram: "Gastroenterology Pathway"
    },
    // Medora Medical Center Patients
    {
      id: "PT-1013",
      hospital: "Medora Medical Center",
      name: "Pooja Nair",
      age: 38,
      gender: "Female",
      bloodGroup: "O-",
      department: "Inpatient Wing A",
      ward: "Nephrology / Internal",
      room: "101-A",
      assignedDoctorId: "DOC-01",
      assignedDoctor: "Dr. Rajesh Mehta",
      status: "Waiting",
      queueNo: "M-01",
      appointmentTime: "08:45 AM",
      admissionDate: "2026-11-17",
      primaryDiagnosis: "Chronic Kidney Disease Stage 3b & Hypertension",
      allergies: ["Vancomycin", "NSAIDs"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: true,
      lastVitals: { bp: "155/94", pulse: 82, temp: 98.4, spo2: 97, resp: 17, glucose: 142, time: "2 hours ago" },
      medicalHistory: "Baseline serum creatinine 2.3 mg/dL. Longstanding diabetic nephropathy.",
      currentMedications: ["Telmisartan 40mg OD", "Furosemide 40mg OD"],
      careProgram: "Renal Care Pathway"
    },
    {
      id: "PT-1014",
      hospital: "Medora Medical Center",
      name: "Sanjay Joshi",
      age: 61,
      gender: "Male",
      bloodGroup: "B+",
      department: "Cardiac Care Unit",
      ward: "CCU Stepdown",
      room: "104-B",
      assignedDoctorId: "DOC-02",
      assignedDoctor: "Dr. Sneha Shah",
      status: "Waiting",
      queueNo: "M-02",
      appointmentTime: "09:15 AM",
      admissionDate: "2026-11-19",
      primaryDiagnosis: "Mitral Valve Prolapse with Mild Regurgitation",
      allergies: ["Morphine"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: false,
      lastVitals: { bp: "114/72", pulse: 94, temp: 98.6, spo2: 99, resp: 16, glucose: 92, time: "3 hours ago" },
      medicalHistory: "Known MVP presenting with episodic atypical non-anginal chest discomfort.",
      currentMedications: ["Bisoprolol 2.5mg OD", "Magnesium Oxide 400mg OD"],
      careProgram: "Cardiac Rehabilitation Program"
    },
    {
      id: "PT-1015",
      hospital: "Medora Medical Center",
      name: "Deepa Rao",
      age: 49,
      gender: "Female",
      bloodGroup: "O+",
      department: "Cardiac Care Unit",
      ward: "CCU Bed 3",
      room: "106-A",
      assignedDoctorId: "DOC-02",
      assignedDoctor: "Dr. Sneha Shah",
      status: "Vitals Pending",
      queueNo: "M-03",
      appointmentTime: "11:15 AM",
      admissionDate: "2026-11-18",
      primaryDiagnosis: "Coronary Artery Disease & Statin Myopathy",
      allergies: ["Statins (Severe Myopathy)", "Codeine"],
      consentRestricted: false,
      isEmergency: false,
      rpmActive: true,
      wearableConnected: true,
      vitalsPending: true,
      lastVitals: { bp: "136/88", pulse: 80, temp: 98.5, spo2: 98, resp: 16, glucose: 104, time: "2 hours ago" },
      medicalHistory: "CAD diagnosed 2024. Developed severe rhabdomyolysis symptoms on Atorvastatin.",
      currentMedications: ["Ezetimibe 10mg OD", "Bempedoic Acid 180mg OD"],
      careProgram: "Cardiac Rehabilitation Program"
    }
  ],

  // 12 Scheduled & Administered Medications (NUR-P1-009)
  medications: [
    { id: "MED-301", hospital: "City General Hospital", patientId: "PT-1001", patientName: "Rahul Sharma", medName: "Amlodipine Besylate", dosage: "5 mg", route: "Oral (Tab)", frequency: "Once Daily", scheduledTime: "10:30 AM", status: "Scheduled", allergyWarning: null, doctor: "Dr. Rajesh Mehta", indication: "Stage 2 Essential Hypertension", adherenceStatus: "High Adherence (94%)", sideEffects: "None reported", notes: "Morning dose with water", administeredBy: null },
    { id: "MED-302", hospital: "City General Hospital", patientId: "PT-1002", patientName: "Priya Patel", medName: "Metoprolol Succinate ER", dosage: "50 mg", route: "Oral (Tab)", frequency: "Once Daily", scheduledTime: "11:00 AM", status: "Scheduled", allergyWarning: "Patient has Aspirin / NSAID Allergy (Caution)", doctor: "Dr. Sneha Shah", indication: "Atrial Tachycardia & Hypertension", adherenceStatus: "High Adherence (92%)", sideEffects: "None reported", notes: "Check pulse before administration", administeredBy: null },
    { id: "MED-303", hospital: "City General Hospital", patientId: "PT-1003", patientName: "Amit Shah", medName: "Ipratropium / Salbutamol", dosage: "0.5mg / 2.5mg", route: "Inhalation (Neb)", frequency: "Q6H", scheduledTime: "11:30 AM", status: "Scheduled", allergyWarning: null, doctor: "Dr. Anita Patel", indication: "COPD Acute Exacerbation", adherenceStatus: "Moderate Adherence (88%)", sideEffects: "Mild Tremor (Previous report)", notes: "Nebulizer mask clean and verified", administeredBy: null },
    { id: "MED-304", hospital: "City General Hospital", patientId: "PT-1004", patientName: "Neha Mehta", medName: "Enoxaparin Sodium", dosage: "40 mg (0.4 mL)", route: "Subcutaneous", frequency: "Once Daily", scheduledTime: "12:00 PM", status: "Scheduled", allergyWarning: "Allergic to Codeine (Alternative Analgesic in Use)", doctor: "Dr. Vikram Joshi", indication: "DVT Post-Operative Prophylaxis", adherenceStatus: "High Adherence (96%)", sideEffects: "None reported", notes: "Rotate injection site (abdomen)", administeredBy: null },
    { id: "MED-305", hospital: "City General Hospital", patientId: "PT-1006", patientName: "Arjun Mehta", medName: "Clindamycin Phosphate", dosage: "600 mg (in 100mL D5W)", route: "IV Infusion", frequency: "Q8H", scheduledTime: "12:30 PM", status: "Missed", allergyWarning: "Allergic to Cephalosporins (Cross-Reactivity Alert)", doctor: "Dr. Vikram Joshi", indication: "Complicated Cellulitis", adherenceStatus: "Dose Missed (Rescheduled)", sideEffects: "N/A - Dose Withheld", missedReason: "Patient away from ward for scheduled limb ultrasound imaging", notes: "Dose held temporarily while in radiology; pharmacy notified to adjust interval.", administeredBy: "Sister Sunita Rao, RN", administeredTime: "12:45 PM" },
    { id: "MED-306", hospital: "City General Hospital", patientId: "PT-1001", patientName: "Rahul Sharma", medName: "Metformin HCl", dosage: "500 mg", route: "Oral (Tab)", frequency: "Twice Daily with food", scheduledTime: "01:00 PM", status: "Scheduled", allergyWarning: null, doctor: "Dr. Rajesh Mehta", indication: "Type 2 Diabetes Mellitus", adherenceStatus: "High Adherence (94%)", sideEffects: "None reported", notes: "Administer with lunch tray", administeredBy: null },
    { id: "MED-307", hospital: "City General Hospital", patientId: "PT-1005", patientName: "Kavita Desai", medName: "Salmeterol / Fluticasone", dosage: "50/250 mcg", route: "Inhalation", frequency: "BD", scheduledTime: "08:00 AM", status: "Given", allergyWarning: null, doctor: "Dr. Rajesh Mehta", indication: "Bronchial Asthma Maintenance", adherenceStatus: "Adherent (100%)", sideEffects: "No adverse reactions observed", notes: "Administered with morning meal. Mouth rinsed post-inhalation.", administeredTime: "08:05 AM", administeredBy: "Sister Sunita Rao, RN" },
    { id: "MED-308", hospital: "City General Hospital", patientId: "PT-1007", patientName: "Riya Shah", medName: "Clopidogrel Bisulfate", dosage: "75 mg", route: "Oral (Tab)", frequency: "OD", scheduledTime: "09:00 AM", status: "Given", allergyWarning: null, doctor: "Dr. Sneha Shah", indication: "Post-PCI Antiplatelet Therapy", adherenceStatus: "Adherent (100%)", sideEffects: "No adverse reactions reported", notes: "Swallowed whole with 100mL water. Patient denies GI upset.", administeredTime: "09:10 AM", administeredBy: "Sister Sunita Rao, RN" },
    { id: "MED-309", hospital: "City General Hospital", patientId: "PT-1008", patientName: "Mehul Patel", medName: "Paracetamol IV Infusion", dosage: "1000 mg (100 mL)", route: "IV Infusion", frequency: "TDS", scheduledTime: "08:30 AM", status: "Given", allergyWarning: "Patient has Morphine Allergy (Non-Opioid Analgesic Prescribed)", doctor: "Dr. Vikram Joshi", indication: "Post-Op Left Hip Arthroplasty Pain", adherenceStatus: "Adherent (100%)", sideEffects: "No adverse reactions; pain score reduced to 2/10", notes: "Infused over 15 minutes via peripheral cannula. Site intact without phlebitis.", administeredTime: "08:35 AM", administeredBy: "Sister Sunita Rao, RN" },
    { id: "MED-310", hospital: "City General Hospital", patientId: "PT-1009", patientName: "Sunita Verma", medName: "Ferrous Ascorbate", dosage: "100 mg elemental iron", route: "Oral (Tab)", frequency: "OD", scheduledTime: "01:30 PM", status: "Scheduled", allergyWarning: null, doctor: "Dr. Rajesh Mehta", indication: "Iron Deficiency Anemia", adherenceStatus: "High Adherence (90%)", sideEffects: "None reported", notes: "Administer on empty stomach with citrus juice", administeredBy: null },
    { id: "MED-311", hospital: "City General Hospital", patientId: "PT-1010", patientName: "Vikram Malhotra", medName: "Diltiazem HCl", dosage: "60 mg", route: "Oral (Tab)", frequency: "TDS", scheduledTime: "02:00 PM", status: "Refused", allergyWarning: null, doctor: "Dr. Sneha Shah", indication: "Rate Control in Atrial Fibrillation", adherenceStatus: "Dose Refused (Attending Notified)", sideEffects: "Nausea reported prior to scheduled dose", refusedReason: "Patient reported acute nausea and requested attending physician review before taking medication", notes: "Patient counseled on rate control importance; Dr. Sneha Shah paged. Prescribed antiemetic cover.", administeredBy: "Sister Sunita Rao, RN", administeredTime: "02:15 PM" },
    { id: "MED-312", hospital: "City General Hospital", patientId: "PT-1012", patientName: "Rajesh Gupta", medName: "Pantoprazole Sodium", dosage: "40 mg", route: "Oral (Cap)", frequency: "BD 30m ac", scheduledTime: "07:30 AM", status: "Given", allergyWarning: null, doctor: "Dr. Rajesh Mehta", indication: "Gastroesophageal Reflux Disease", adherenceStatus: "Adherent (100%)", sideEffects: "No adverse reactions observed", notes: "Taken 30 minutes before breakfast as prescribed.", administeredTime: "07:35 AM", administeredBy: "Sister Sunita Rao, RN" }
  ],

  // 15 Vital Records (NUR-P1-007)
  vitalsLog: [
    { id: "VIT-401", patientId: "PT-1001", timestamp: "2026-11-20 08:00 AM", systolic: 168, diastolic: 102, pulse: 88, temp: 98.6, spo2: 97, resp: 18, glucose: 178, painScore: 2, height: 174, weight: 82, bmi: 27.1, cholesterol: 195, manualType: "Headache Intensity", manualVal: "Moderate throbbing", recordedBy: "Sister Sunita Rao, RN", status: "High BP Alert" },
    { id: "VIT-402", patientId: "PT-1002", timestamp: "2026-11-20 07:30 AM", systolic: 138, diastolic: 86, pulse: 104, temp: 99.1, spo2: 92, resp: 22, glucose: 110, painScore: 4, height: 160, weight: 58, bmi: 22.7, cholesterol: 180, manualType: "Capillary Refill", manualVal: "< 2 seconds", recordedBy: "Sister Sunita Rao, RN", status: "Tachycardia & Low SpO2" },
    { id: "VIT-403", patientId: "PT-1003", timestamp: "2026-11-20 08:30 AM", systolic: 124, diastolic: 80, pulse: 76, temp: 98.4, spo2: 95, resp: 16, glucose: 102, painScore: 1, height: 168, weight: 70, bmi: 24.8, cholesterol: 165, manualType: "Incentive Spirometry", manualVal: "1350 mL", recordedBy: "Sister Sunita Rao, RN", status: "Normal" },
    { id: "VIT-404", patientId: "PT-1004", timestamp: "2026-11-20 07:00 AM", systolic: 118, diastolic: 74, pulse: 82, temp: 98.8, spo2: 99, resp: 16, glucose: 94, painScore: 5, height: 165, weight: 62, bmi: 22.8, cholesterol: 172, manualType: "Wound Exudate", manualVal: "Serous minimal", recordedBy: "Sister Sunita Rao, RN", status: "Post-op Pain Managed" },
    { id: "VIT-405", patientId: "PT-1005", timestamp: "2026-11-20 07:45 AM", systolic: 124, diastolic: 78, pulse: 84, temp: 98.5, spo2: 94, resp: 20, glucose: 112, painScore: 2, height: 158, weight: 64, bmi: 25.6, cholesterol: 188, manualType: "Peak Flow", manualVal: "320 L/min", recordedBy: "Sister Sunita Rao, RN", status: "SpO2 Borderline" },
    { id: "VIT-406", patientId: "PT-1006", timestamp: "2026-11-20 08:15 AM", systolic: 130, diastolic: 84, pulse: 86, temp: 100.2, spo2: 98, resp: 17, glucose: 124, painScore: 3, height: 172, weight: 76, bmi: 25.7, cholesterol: 190, manualType: "Erythema Margin", manualVal: "1.5 cm", recordedBy: "Sister Sunita Rao, RN", status: "Low Grade Fever" },
    { id: "VIT-407", patientId: "PT-1007", timestamp: "2026-11-20 07:15 AM", systolic: 142, diastolic: 90, pulse: 74, temp: 98.4, spo2: 98, resp: 16, glucose: 106, painScore: 0, height: 162, weight: 68, bmi: 25.9, cholesterol: 178, manualType: "Pupil Light Reflex", manualVal: "Brisk bilaterally", recordedBy: "Sister Sunita Rao, RN", status: "Stage 1 Hypertension" },
    { id: "VIT-408", patientId: "PT-1008", timestamp: "2026-11-20 08:40 AM", systolic: 126, diastolic: 80, pulse: 72, temp: 98.6, spo2: 97, resp: 15, glucose: 118, painScore: 3, height: 170, weight: 79, bmi: 27.3, cholesterol: 210, manualType: "Hip Flexion", manualVal: "88 degrees", recordedBy: "Sister Sunita Rao, RN", status: "Normal" }
  ],

  // 8 Longitudinal Care Plans (NUR-P1-010)
  carePlans: [
    {
      id: "CP-601",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      planName: "Hypertension Management",
      goals: "Stabilize systolic BP < 130 mmHg and diastolic < 80 mmHg; fasting blood sugar < 125 mg/dL.",
      intervention: "Q4H BP monitoring, medication adherence counseling, low-sodium dietary checks, daily weight tracking.",
      monitoringParameters: "Blood Pressure (Q4H), Mean Arterial Pressure (MAP), Heart Rate, Fluid Intake/Output",
      targetRange: "BP: 110-130 / 70-80 mmHg",
      alertThreshold: "SBP > 160 or DBP > 95 mmHg",
      programLinked: "Cardiometabolic Care Program",
      custodian: "Sister Sunita Rao, RN & Dr. Rajesh Mehta",
      startDate: "2026-11-18",
      nextFollowUp: "Today, 02:00 PM",
      progress: 70,
      status: "Active",
      assignedTasks: [
        { id: "CT-601-1", title: "Q4H Blood Pressure & MAP Measurement", frequency: "Q4H", status: "Completed", completedAt: "10:00 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-601-2", title: "Low Sodium Dietary Compliance Verification", frequency: "TDS", status: "Completed", completedAt: "12:30 PM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-601-3", title: "DASH Diet & Medication Adherence Counseling", frequency: "Once Daily", status: "Pending", completedAt: null, completedBy: null },
        { id: "CT-601-4", title: "Daily Weight & Fluid Balance Recording", frequency: "Once Daily", status: "Pending", completedAt: null, completedBy: null }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 70,
          dailyProgressNotes: "Morning BP stabilized at 128/82 mmHg following scheduled Amlodipine administration. No hypertensive headache reported.",
          patientResponse: "Patient states feeling relaxed, comfortable with low-sodium meal plan, denies dizziness or visual blurring.",
          followUpNotes: "Re-evaluate sitting and standing BP at 02:00 PM before discharge counseling.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-602",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      planName: "Diabetes Monitoring & Glycemic Control",
      goals: "Maintain capillary blood glucose 90–130 mg/dL pre-prandial and < 160 mg/dL 2h post-prandial.",
      intervention: "Pre-meal fingerstick glucose checks, insulin sliding scale monitoring, hypoglycemia screening, diabetic foot inspection.",
      monitoringParameters: "Capillary Blood Glucose (AC & PC), Urine Ketones, Skin/Foot Integrity",
      targetRange: "Glucose: 90 - 130 mg/dL",
      alertThreshold: "Glucose < 70 or > 220 mg/dL",
      programLinked: "Diabetes Comprehensive Care",
      custodian: "Sister Sunita Rao, RN & Dr. Sneha Shah",
      startDate: "2026-11-19",
      nextFollowUp: "Today, 03:00 PM",
      progress: 45,
      status: "Active",
      assignedTasks: [
        { id: "CT-602-1", title: "Pre-breakfast Capillary Blood Glucose Check", frequency: "BD", status: "Completed", completedAt: "07:30 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-602-2", title: "Insulin Subcutaneous Injection Supervision", frequency: "BD", status: "Completed", completedAt: "08:00 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-602-3", title: "Pre-lunch Capillary Blood Glucose Check", frequency: "BD", status: "Pending", completedAt: null, completedBy: null },
        { id: "CT-602-4", title: "Daily Diabetic Foot & Pressure Point Inspection", frequency: "Once Daily", status: "Pending", completedAt: null, completedBy: null }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 45,
          dailyProgressNotes: "Fasting blood sugar recorded at 110 mg/dL. Prescribed insulin administered without adverse reaction.",
          patientResponse: "Patient cooperative, verbalized understanding of hypoglycemia symptoms (sweating, tremor).",
          followUpNotes: "Check post-prandial glucose 2 hours after lunch tray.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-603",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      planName: "Post-Operative Recovery & Early Mobilization",
      goals: "Ambulate 50m with minimal assistance; achieve incentive spirometry volume > 1200 mL; pain score <= 3/10.",
      intervention: "Incentive spirometry Q2H while awake, progressive bed-to-chair transfers, deep breathing exercises, calf pump exercises.",
      monitoringParameters: "SpO2, Incentive Spirometer Volume (mL), Pain Score (0-10), Ambulation Distance (m)",
      targetRange: "Pain: <= 3/10; SpO2 >= 95%",
      alertThreshold: "SpO2 < 92% or Fever > 100.4°F",
      programLinked: "Surgical Recovery Pathway",
      custodian: "Sister Sunita Rao, RN & Dr. Anita Patel",
      startDate: "2026-11-17",
      nextFollowUp: "Today, 01:30 PM",
      progress: 85,
      status: "Active",
      assignedTasks: [
        { id: "CT-603-1", title: "Q2H Incentive Spirometry Volume Coaching", frequency: "Q2H", status: "Completed", completedAt: "09:00 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-603-2", title: "Assisted Bed-to-Chair Transfer & Ambulation", frequency: "TDS", status: "Completed", completedAt: "10:30 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-603-3", title: "Post-Op Pain Scale Re-assessment", frequency: "Q4H", status: "Pending", completedAt: null, completedBy: null }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 85,
          dailyProgressNotes: "Incentive spirometry achieved 1350 mL. Ambulated 40m in corridor with one-person support.",
          patientResponse: "Patient motivated, reported pain well-controlled at 2/10. No dizzy spells during ambulation.",
          followUpNotes: "Progress to independent corridor walking with walker in afternoon shift.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-604",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      planName: "Cardiac Rehabilitation & Telemetry Oversight",
      goals: "Maintain resting heart rate 60–80 bpm; zero ectopic beats on telemetry; gradual exercise tolerance.",
      intervention: "Continuous ECG lead inspection, daily orthostatic vitals, telemetry strip rhythm analysis, light mobility.",
      monitoringParameters: "Continuous Telemetry ECG Rhythm, Resting Heart Rate, Orthostatic Blood Pressure",
      targetRange: "Resting HR: 60 - 85 bpm",
      alertThreshold: "HR > 110 or Pauses > 2.5s",
      programLinked: "Cardiac Rehabilitation Program",
      custodian: "Sister Sunita Rao, RN & Dr. Vikram Joshi",
      startDate: "2026-11-19",
      nextFollowUp: "Tomorrow, 10:00 AM",
      progress: 55,
      status: "Active",
      assignedTasks: [
        { id: "CT-604-1", title: "Telemetry Electrode & Battery Check", frequency: "Once Daily", status: "Completed", completedAt: "08:15 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-604-2", title: "Orthostatic Blood Pressure (Lying & Standing)", frequency: "BD", status: "Pending", completedAt: null, completedBy: null }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 55,
          dailyProgressNotes: "Sinus rhythm maintained on telemetry with heart rate 72 bpm. Zero arrhythmias detected.",
          patientResponse: "Patient denies palpitations or chest tightness. Tolerating light chair sitting.",
          followUpNotes: "Continue telemetry monitoring until tomorrow morning physician rounds.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-605",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Kavita Desai",
      planName: "Respiratory Monitoring & Airway Clearance",
      goals: "Maintain SpO2 >= 95% on room air; peak expiratory flow > 80% personal best; clear breath sounds bilaterally.",
      intervention: "Nebulizer bronchodilator therapy Q6H, peak flow recording twice daily, breathing pattern assessment.",
      monitoringParameters: "SpO2 (Continuous), Peak Expiratory Flow (PEF), Respiratory Rate, Auscultation",
      targetRange: "SpO2: 95 - 100%; PEF > 350 L/min",
      alertThreshold: "SpO2 < 92% or Wheeze at Rest",
      programLinked: "Chronic Respiratory Pathway",
      custodian: "Sister Sunita Rao, RN & Dr. Rajesh Mehta",
      startDate: "2026-11-16",
      nextFollowUp: "Today, 04:00 PM",
      progress: 60,
      status: "Active",
      assignedTasks: [
        { id: "CT-605-1", title: "Morning Bronchodilator Inhalation Verification", frequency: "BD", status: "Completed", completedAt: "08:00 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-605-2", title: "Peak Flow Meter Measurement (Pre & Post)", frequency: "BD", status: "Pending", completedAt: null, completedBy: null }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 60,
          dailyProgressNotes: "Peak expiratory flow reached 320 L/min. SpO2 stable at 95% on room air.",
          patientResponse: "Patient states breathing feels easier; no nocturnal cough reported.",
          followUpNotes: "Repeat PEF check at 04:00 PM prior to evening nebulizer dose.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-606",
      hospital: "City General Hospital",
      patientId: "PT-1006",
      patientName: "Arjun Mehta",
      planName: "Wound Care Management & Tissue Healing",
      goals: "Achieve complete surgical margin granulation; clean base with zero purulent exudate or periwound erythema.",
      intervention: "Daily aseptic dressing changes with silver alginate, wound size measurement, photo documentation.",
      monitoringParameters: "Wound Bed Granulation (%), Exudate Volume & Type, Periwound Margin Erythema (cm)",
      targetRange: "Exudate: Serous/Minimal; Pain <= 2",
      alertThreshold: "Purulent drainage, Erythema > 2cm",
      programLinked: "Wound Care Pathway",
      custodian: "Sister Sunita Rao, RN & Dr. Vikram Joshi",
      startDate: "2026-11-18",
      nextFollowUp: "Tomorrow, 09:00 AM",
      progress: 75,
      status: "Active",
      assignedTasks: [
        { id: "CT-606-1", title: "Sterile Dressing Change & Wound Inspection", frequency: "Once Daily", status: "Completed", completedAt: "11:00 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-606-2", title: "Periwound Skin Protection & Barrier Cream", frequency: "Once Daily", status: "Completed", completedAt: "11:15 AM", completedBy: "Sister Sunita Rao, RN" }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 75,
          dailyProgressNotes: "Dressing changed using aseptic non-touch technique. Wound bed 80% pink granulation, minimal serous exudate.",
          patientResponse: "Patient reports dressing is comfortable, mild soreness (2/10) during removal.",
          followUpNotes: "Next dressing evaluation scheduled for tomorrow morning.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-607",
      hospital: "City General Hospital",
      patientId: "PT-1007",
      patientName: "Riya Shah",
      planName: "Medication Adherence & Stroke Prevention",
      goals: "100% adherence to dual antiplatelet and antihypertensive regimen; zero bleeding events; understand warning signs.",
      intervention: "Pill organizer verification, daily neurological pupil and limb power checks, bleeding screening.",
      monitoringParameters: "Blood Pressure, Neurological GCS Score, Bleeding Sign Screen (Gums/Stool)",
      targetRange: "BP: < 135/85 mmHg; GCS: 15/15",
      alertThreshold: "Epistaxis, Petechiae, GCS < 15",
      programLinked: "Neurovascular Recovery Program",
      custodian: "Sister Sunita Rao, RN & Dr. Sneha Shah",
      startDate: "2026-11-15",
      nextFollowUp: "Today, 05:00 PM",
      progress: 100,
      status: "Completed",
      assignedTasks: [
        { id: "CT-607-1", title: "Dual Antiplatelet Adherence Confirmation", frequency: "Once Daily", status: "Completed", completedAt: "09:00 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-607-2", title: "Target Stroke Warning Sign Comprehension Quiz", frequency: "Once Daily", status: "Completed", completedAt: "10:00 AM", completedBy: "Sister Sunita Rao, RN" }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 100,
          dailyProgressNotes: "Completed full stroke prevention checklist. Patient demonstrated complete FAST recall.",
          patientResponse: "Patient confident with medication regimen and emergency contact protocol.",
          followUpNotes: "Plan goals achieved; transition to outpatient community follow-up.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    },
    {
      id: "CP-608",
      hospital: "City General Hospital",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      planName: "Joint Replacement Rehab & Mobility Training",
      goals: "Safe unassisted transfers; independent ambulation 30m with frame; active knee/hip flexion > 85 degrees.",
      intervention: "Physical therapy coordination, CPM machine supervision, DVT prophylaxis monitoring.",
      monitoringParameters: "Joint Range of Motion (Degrees), Ambulation Distance (m), DVT Sign Assessment",
      targetRange: "Flexion > 85°; Pain <= 3 on movement",
      alertThreshold: "Calf swelling / Homan sign positive",
      programLinked: "Orthopedic Rehabilitation Pathway",
      custodian: "Sister Sunita Rao, RN & Dr. Vikram Joshi",
      startDate: "2026-11-17",
      nextFollowUp: "Today, 02:30 PM",
      progress: 70,
      status: "Active",
      assignedTasks: [
        { id: "CT-608-1", title: "Post-Op Left Hip Range of Motion & CPM Protocol", frequency: "BD", status: "Completed", completedAt: "09:30 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-608-2", title: "Calf Circumference & DVT Prophylaxis Check", frequency: "Once Daily", status: "Completed", completedAt: "10:15 AM", completedBy: "Sister Sunita Rao, RN" },
        { id: "CT-608-3", title: "Afternoon Physiotherapy Assisted Walk", frequency: "Once Daily", status: "Pending", completedAt: null, completedBy: null }
      ],
      dailyProgressLog: [
        {
          date: "2026-11-20",
          shift: "Morning Shift",
          progressPercent: 70,
          dailyProgressNotes: "Hip flexion reached 88 degrees. Ambulated 25 meters with rolling walker.",
          patientResponse: "Patient eager to walk, reported mild stiffness but no sharp pain.",
          followUpNotes: "Supervise afternoon walking session at 02:30 PM.",
          nurseName: "Sister Sunita Rao, RN"
        }
      ]
    }
  ],

  // 14 Certified Doctor Clinical Orders across 7 Categories (NUR-P1-012)
  doctorOrders: [
    {
      id: "ORD-101",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "204-A",
      category: "Medication Orders",
      doctor: "Dr. Rajesh Mehta",
      department: "Internal Medicine",
      orderText: "Tab Amlodipine Besylate 5 mg PO Once Daily in morning",
      instructions: "Hold if SBP < 100 mmHg. Recheck BP in 1 hour if symptomatic dizziness reported.",
      date: "2026-11-20 08:00 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "08:15 AM",
      executionStatus: "Followed in eMAR"
    },
    {
      id: "ORD-102",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      room: "205-B",
      category: "Medication Orders",
      doctor: "Dr. Sneha Shah",
      department: "Cardiology",
      orderText: "Tab Metoprolol Succinate ER 50 mg PO Once Daily with morning meal",
      instructions: "Check apical heart rate prior to dose; hold if HR < 55 bpm. Note patient Aspirin allergy.",
      date: "2026-11-20 08:30 AM",
      priority: "High",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "08:45 AM",
      executionStatus: "Followed in eMAR"
    },
    {
      id: "ORD-103",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "204-A",
      category: "Laboratory Orders",
      doctor: "Dr. Rajesh Mehta",
      department: "Internal Medicine",
      orderText: "Serum Electrolytes (Na+, K+, Cl-), BUN, Serum Creatinine, eGFR",
      instructions: "Collect venous blood in green-top lithium heparin tube; send immediately to STAT lab.",
      date: "2026-11-20 07:30 AM",
      priority: "Stat",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "07:40 AM",
      executionStatus: "Specimen Sent to Lab"
    },
    {
      id: "ORD-104",
      hospital: "City General Hospital",
      patientId: "PT-1011",
      patientName: "Ananya Sen",
      room: "308-A",
      category: "Laboratory Orders",
      doctor: "Dr. Anita Patel",
      department: "Hematology",
      orderText: "Complete Blood Count (CBC) with Differential and Manual Platelet Count",
      instructions: "Draw in purple-top EDTA tube. Invert gently 8-10 times. Phlebotomy complete.",
      date: "2026-11-20 07:00 AM",
      priority: "High",
      status: "Completed",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "07:15 AM",
      executionStatus: "Results Available in Portal"
    },
    {
      id: "ORD-105",
      hospital: "City General Hospital",
      patientId: "PT-1006",
      patientName: "Arjun Mehta",
      room: "210-A",
      category: "Imaging Orders",
      doctor: "Dr. Vikram Joshi",
      department: "General Surgery",
      orderText: "Venous Doppler Ultrasound Left Lower Extremity (Rule out DVT)",
      instructions: "Transport patient to Ultrasound Suite Bedside or call portable sonographer. Keep limb elevated.",
      date: "2026-11-20 09:00 AM",
      priority: "High",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "09:15 AM",
      executionStatus: "Scheduled at 11:30 AM"
    },
    {
      id: "ORD-106",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      room: "206-A",
      category: "Imaging Orders",
      doctor: "Dr. Anita Patel",
      department: "Pulmonology",
      orderText: "Portable Chest X-Ray PA & Lateral View (Post-Op Lung Expansion Check)",
      instructions: "Patient can sit upright in bed for exposure. Shield reproductive organs.",
      date: "2026-11-20 09:30 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "09:40 AM",
      executionStatus: "Radiology Tech En Route"
    },
    {
      id: "ORD-107",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "204-A",
      category: "Nursing Instructions",
      doctor: "Dr. Rajesh Mehta",
      department: "Internal Medicine",
      orderText: "Strict Q4H Vital Signs Monitoring and Neurological Pupil Assessment",
      instructions: "Chart NEWS2 score every 4 hours. Escalate immediately if NEWS2 >= 5 or if SBP > 160 mmHg.",
      date: "2026-11-20 08:00 AM",
      priority: "High",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "08:10 AM",
      executionStatus: "Active on Nursing Taskboard"
    },
    {
      id: "ORD-108",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      room: "208-B",
      category: "Nursing Instructions",
      doctor: "Dr. Vikram Joshi",
      department: "General Surgery",
      orderText: "Daily Aseptic Surgical Wound Dressing Change with Silver Alginate",
      instructions: "Use sterile technique; inspect distal skin margins for cellulitis or erythema. Document exudate volume.",
      date: "2026-11-20 08:30 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "08:45 AM",
      executionStatus: "In Progress"
    },
    {
      id: "ORD-109",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "204-A",
      category: "Diet Orders",
      doctor: "Dr. Rajesh Mehta",
      department: "Internal Medicine",
      orderText: "Low-Sodium (DASH) Cardiac Diet (< 2,000 mg Na/day), Fluid Restriction 1.5 L/day",
      instructions: "Ensure kitchen delivers cardiac tray. Record daily morning weight and intake/output balance.",
      date: "2026-11-20 07:00 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "07:15 AM",
      executionStatus: "Dietary Service Notified"
    },
    {
      id: "ORD-110",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      room: "205-B",
      category: "Diet Orders",
      doctor: "Dr. Sneha Shah",
      department: "Endocrinology",
      orderText: "Consistent Carbohydrate Diabetic Diet (1,800 kcal/day), NPO after midnight for fasting labs",
      instructions: "Coordinate meals with subcutaneous insulin sliding scale. Mid-afternoon snack permitted.",
      date: "2026-11-20 07:15 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "07:30 AM",
      executionStatus: "Kitchen Order Active"
    },
    {
      id: "ORD-111",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      room: "206-A",
      category: "Activity Orders",
      doctor: "Dr. Anita Patel",
      department: "Pulmonology",
      orderText: "Progressive Early Ambulation Protocol — Out of Bed to Chair TID, Ambulate 30m with 1 Assist",
      instructions: "Apply non-skid footwear. Ensure incentive spirometry 10 breaths every waking hour.",
      date: "2026-11-20 08:00 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "08:20 AM",
      executionStatus: "Assisted Walk Done 10:30 AM"
    },
    {
      id: "ORD-112",
      hospital: "City General Hospital",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      room: "305-B",
      category: "Activity Orders",
      doctor: "Dr. Vikram Joshi",
      department: "Orthopedics",
      orderText: "Weight-Bearing As Tolerated (WBAT) with Rolling Walker, Physical Therapy Twice Daily",
      instructions: "Hip precautions: Maintain abduction pillow while supine; do not flex hip past 90 degrees.",
      date: "2026-11-20 08:30 AM",
      priority: "High",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "08:40 AM",
      executionStatus: "Physical Therapy Scheduled"
    },
    {
      id: "ORD-113",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "204-A",
      category: "Follow-up Instructions",
      doctor: "Dr. Rajesh Mehta",
      department: "Internal Medicine",
      orderText: "Hypertension Specialist Follow-up Consultation & Outpatient Holter ECG Scheduling",
      instructions: "Provide patient with discharge BP tracking diary; schedule appointment at Cardiology OPD within 7 days.",
      date: "2026-11-20 09:00 AM",
      priority: "Routine",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "09:10 AM",
      executionStatus: "Discharge Packet Prepared"
    },
    {
      id: "ORD-114",
      hospital: "City General Hospital",
      patientId: "PT-1007",
      patientName: "Riya Shah",
      room: "302-A",
      category: "Follow-up Instructions",
      doctor: "Dr. Sneha Shah",
      department: "Neurology",
      orderText: "Post-Stroke Rehabilitation Assessment & Antiplatelet Compliance Review",
      instructions: "Schedule speech and occupational therapy evaluation prior to discharge. Confirm caregiver training.",
      date: "2026-11-20 09:30 AM",
      priority: "High",
      status: "Active",
      acknowledgedBy: "Sister Sunita Rao, RN",
      acknowledgedAt: "09:45 AM",
      executionStatus: "Caregiver Training Arranged"
    }
  ],

  // =========================================================================
  // LABORATORY ORDERS & DIAGNOSTIC REQUISITIONS (NUR-P1-013)
  // =========================================================================
  labStaffProfile: {
    name: "Sister Sunita Rao, RN",
    staffId: "LAB-RN-8821",
    role: "Lead Clinical Nurse & Specimen Collector",
    department: "Clinical Pathology & Specimen Diagnostics",
    hospital: "City General Hospital",
    shift: "Day Shift (07:00 - 15:30)",
    verificationStatus: "Verified Certified Phlebotomist (CPT)",
    verificationBadge: "Medora Certified Clinical Practitioner",
    licenseNumber: "MED-LAB-2024-88492",
    verificationDate: "2026-01-15",
    expiryDate: "2028-01-15",
    accreditation: "NABL & CAP Certified Diagnostic Personnel",
    phone: "+91 98765 43210",
    email: "sunita.rao@citygen.org"
  },

  labOrders: [
    {
      id: "LAB-401",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "Room 302-A",
      investigation: "Comprehensive Metabolic Panel (CMP)",
      category: "Clinical Chemistry",
      sampleType: "Venous Blood",
      tubeType: "Gold Top (SST) Gel Separator Tube",
      fastingRequired: true,
      priority: "Routine",
      doctor: "Dr. Rajesh Mehta, MD",
      department: "Internal Medicine",
      orderDate: "Today, 07:30 AM",
      preparationStatus: "Patient Prepared",
      preparationNotes: "Patient verified NPO since 22:00 last night. Bilateral antecubital veins assessed and right arm prepped with chlorhexidine.",
      sampleStatus: "Pending Collection",
      collectionSite: "Right antecubital fossa",
      collectedBy: null,
      collectedAt: null,
      transportMethod: "Pneumatic Tube Station #3",
      sentAt: null,
      resultStatus: "Pending Collection",
      criticalAlert: false,
      criticalDetail: null,
      criticalCallback: null,
      resultSummary: "Pending specimen draw & clinical chemistry analyzer run.",
      results: [],
      previousResults: [
        { analyte: "Fasting Blood Glucose", value: "178", unit: "mg/dL", refRange: "70 - 99", flag: "High", date: "Nov 25" },
        { analyte: "Blood Urea Nitrogen (BUN)", value: "26", unit: "mg/dL", refRange: "7 - 20", flag: "High", date: "Nov 25" },
        { analyte: "Serum Creatinine", value: "1.32", unit: "mg/dL", refRange: "0.7 - 1.2", flag: "High", date: "Nov 25" },
        { analyte: "Serum Sodium", value: "139", unit: "mEq/L", refRange: "135 - 145", flag: "Normal", date: "Nov 25" },
        { analyte: "Serum Potassium", value: "4.7", unit: "mEq/L", refRange: "3.5 - 5.0", flag: "Normal", date: "Nov 25" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist)",
      certifiedAt: null
    },
    {
      id: "LAB-402",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      room: "Room 108-B",
      investigation: "High-Sensitivity Cardiac Troponin T (hs-cTnT) & CK-MB",
      category: "Cardiac Biomarkers",
      sampleType: "Venous Blood",
      tubeType: "Light Green (Lithium Heparin PST) Tube",
      fastingRequired: false,
      priority: "Stat",
      doctor: "Dr. Sneha Shah, MD",
      department: "Cardiology",
      orderDate: "Today, 08:45 AM",
      preparationStatus: "Patient Prepared",
      preparationNotes: "STAT cardiac biomarker draw verified; patient in semi-Fowler position; continuous telemetry verified.",
      sampleStatus: "Sample Collected",
      collectionSite: "Left median cubital vein",
      collectedBy: "Sister Sunita Rao, RN",
      collectedAt: "Today, 09:00 AM",
      transportMethod: "Biohazard Chilled Stat Courier",
      sentAt: "Today, 09:10 AM",
      resultStatus: "Results Available",
      criticalAlert: true,
      criticalDetail: "CRITICAL HIGH: hs-cTnT 185 ng/L (Panic Threshold > 14 ng/L). Acute myocardial injury pattern.",
      criticalCallback: {
        reportedTo: "Dr. Sneha Shah, MD",
        callbackTime: "09:35 AM",
        readbackConfirmed: true,
        nurseNotes: "Critical panic value phoned immediately to Dr. Shah. Repeat 3-hour draw ordered; stat 12-lead ECG obtained; patient placed on continuous telemetry."
      },
      resultSummary: "Severe acute myocardial elevation confirmed. Emergency cardiology intervention required.",
      results: [
        { analyte: "High-Sensitivity Troponin T (hs-cTnT)", value: "185", unit: "ng/L", refRange: "< 14", flag: "Critical High" },
        { analyte: "Creatine Kinase-MB (CK-MB)", value: "18.4", unit: "ng/mL", refRange: "0.0 - 5.0", flag: "Critical High" },
        { analyte: "Total Creatine Kinase (CPK)", value: "395", unit: "U/L", refRange: "30 - 200", flag: "High" },
        { analyte: "Myoglobin", value: "112", unit: "ng/mL", refRange: "25 - 72", flag: "High" }
      ],
      previousResults: [
        { analyte: "High-Sensitivity Troponin T (hs-cTnT)", value: "24", unit: "ng/L", refRange: "< 14", flag: "High", date: "Yesterday" },
        { analyte: "Creatine Kinase-MB (CK-MB)", value: "4.2", unit: "ng/mL", refRange: "0.0 - 5.0", flag: "Normal", date: "Yesterday" },
        { analyte: "Total Creatine Kinase (CPK)", value: "185", unit: "U/L", refRange: "30 - 200", flag: "Normal", date: "Yesterday" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist - Central Pathology)",
      certifiedAt: "Today, 09:30 AM"
    },
    {
      id: "LAB-403",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Verma",
      room: "Room 214-A",
      investigation: "Complete Blood Count (CBC) with Automated Differential",
      category: "Hematology",
      sampleType: "Venous Blood",
      tubeType: "Lavender Top (K2 EDTA) Tube",
      fastingRequired: false,
      priority: "Routine",
      doctor: "Dr. Rajesh Mehta, MD",
      department: "Internal Medicine",
      orderDate: "Today, 08:00 AM",
      preparationStatus: "Pending Prep",
      preparationNotes: "Awaiting morning vitals before venipuncture.",
      sampleStatus: "Pending Collection",
      collectionSite: null,
      collectedBy: null,
      collectedAt: null,
      transportMethod: "Pneumatic Tube Station #3",
      sentAt: null,
      resultStatus: "Pending Collection",
      criticalAlert: false,
      criticalDetail: null,
      criticalCallback: null,
      resultSummary: "Pending specimen draw.",
      results: [],
      previousResults: [
        { analyte: "Hemoglobin (Hb)", value: "12.2", unit: "g/dL", refRange: "13.5 - 17.5", flag: "Low", date: "Nov 22" },
        { analyte: "Hematocrit (Hct)", value: "37.5", unit: "%", refRange: "41.0 - 50.0", flag: "Low", date: "Nov 22" },
        { analyte: "White Blood Cell (WBC)", value: "10.4", unit: "x10^3/mcL", refRange: "4.5 - 11.0", flag: "Normal", date: "Nov 22" },
        { analyte: "Platelet Count", value: "240", unit: "x10^3/mcL", refRange: "150 - 450", flag: "Normal", date: "Nov 22" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist)",
      certifiedAt: null
    },
    {
      id: "LAB-404",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      room: "Room 405-B",
      investigation: "Serum Electrolytes & Renal Function Panel",
      category: "Clinical Chemistry",
      sampleType: "Venous Blood",
      tubeType: "Gold Top (SST) Gel Separator Tube",
      fastingRequired: false,
      priority: "Urgent",
      doctor: "Dr. Vikram Joshi, MD",
      department: "General Surgery",
      orderDate: "Today, 09:15 AM",
      preparationStatus: "Patient Prepared",
      preparationNotes: "Post-op abdominal surgery fluid balance check verified.",
      sampleStatus: "Sent to Lab",
      collectionSite: "Right cephalic vein",
      collectedBy: "Sister Sunita Rao, RN",
      collectedAt: "Today, 09:30 AM",
      transportMethod: "Pneumatic Tube Station #2",
      sentAt: "Today, 09:40 AM",
      resultStatus: "In Processing",
      criticalAlert: false,
      criticalDetail: null,
      criticalCallback: null,
      resultSummary: "Specimen received by automated chemistry line; analyzer run in progress.",
      results: [],
      previousResults: [
        { analyte: "Serum Sodium", value: "138", unit: "mEq/L", refRange: "135 - 145", flag: "Normal", date: "Nov 26" },
        { analyte: "Serum Potassium", value: "4.1", unit: "mEq/L", refRange: "3.5 - 5.0", flag: "Normal", date: "Nov 26" },
        { analyte: "Serum Chloride", value: "102", unit: "mEq/L", refRange: "98 - 106", flag: "Normal", date: "Nov 26" },
        { analyte: "Serum Bicarbonate", value: "24", unit: "mEq/L", refRange: "22 - 29", flag: "Normal", date: "Nov 26" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist)",
      certifiedAt: null
    },
    {
      id: "LAB-405",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      room: "Room 112-A",
      investigation: "Arterial Blood Gas (ABG) & Lactate",
      category: "Critical Care Diagnostics",
      sampleType: "Arterial Blood",
      tubeType: "Pre-heparinized Blood Gas Syringe",
      fastingRequired: false,
      priority: "Stat",
      doctor: "Dr. Ananya Roy, MD",
      department: "Pulmonology",
      orderDate: "Today, 08:15 AM",
      preparationStatus: "Patient Prepared",
      preparationNotes: "Modified Allen's test positive bilaterally; collateral circulation verified in right radial artery.",
      sampleStatus: "Sent to Lab",
      collectionSite: "Right radial artery",
      collectedBy: "Sister Sunita Rao, RN",
      collectedAt: "Today, 08:30 AM",
      transportMethod: "Crushed Ice Slurry Hand Delivery",
      sentAt: "Today, 08:35 AM",
      resultStatus: "Results Available",
      criticalAlert: true,
      criticalDetail: "CRITICAL LOW: pH 7.28 & PaO2 58 mmHg on Room Air; PaCO2 56 mmHg. Acute respiratory acidosis.",
      criticalCallback: {
        reportedTo: "Dr. Ananya Roy, MD",
        callbackTime: "08:52 AM",
        readbackConfirmed: true,
        nurseNotes: "Respiratory therapy notified; patient initiated on high-flow nasal cannula at 35 L/min 40% FiO2."
      },
      resultSummary: "Severe hypoxemia with hypercapnic respiratory acidosis.",
      results: [
        { analyte: "Arterial pH", value: "7.28", unit: "pH units", refRange: "7.35 - 7.45", flag: "Critical Low" },
        { analyte: "PaO2", value: "58", unit: "mmHg", refRange: "75 - 100", flag: "Critical Low" },
        { analyte: "PaCO2", value: "56", unit: "mmHg", refRange: "35 - 45", flag: "Critical High" },
        { analyte: "Serum HCO3", value: "26", unit: "mEq/L", refRange: "22 - 28", flag: "Normal" },
        { analyte: "Arterial Base Excess", value: "-2.1", unit: "mEq/L", refRange: "-2.0 - +2.0", flag: "Low" },
        { analyte: "Arterial Lactate", value: "2.4", unit: "mmol/L", refRange: "0.5 - 2.0", flag: "High" }
      ],
      previousResults: [
        { analyte: "Arterial pH", value: "7.36", unit: "pH units", refRange: "7.35 - 7.45", flag: "Normal", date: "Nov 24" },
        { analyte: "PaO2", value: "78", unit: "mmHg", refRange: "75 - 100", flag: "Normal", date: "Nov 24" },
        { analyte: "PaCO2", value: "42", unit: "mmHg", refRange: "35 - 45", flag: "Normal", date: "Nov 24" },
        { analyte: "Serum HCO3", value: "25", unit: "mEq/L", refRange: "22 - 28", flag: "Normal", date: "Nov 24" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist - Central Pathology)",
      certifiedAt: "Today, 08:50 AM"
    },
    {
      id: "LAB-406",
      hospital: "City General Hospital",
      patientId: "PT-1006",
      patientName: "Kavita Krishnan",
      room: "Room 310-B",
      investigation: "Glycated Hemoglobin (HbA1c) & Fasting Lipid Profile",
      category: "Endocrinology & Lipids",
      sampleType: "Venous Blood",
      tubeType: "Gold Top (SST) & Lavender Top (EDTA)",
      fastingRequired: true,
      priority: "Routine",
      doctor: "Dr. Rajesh Mehta, MD",
      department: "Internal Medicine",
      orderDate: "Today, 07:45 AM",
      preparationStatus: "Patient Prepared",
      preparationNotes: "12-hour strict fasting confirmed with patient and inpatient dietary records.",
      sampleStatus: "Sent to Lab",
      collectionSite: "Left cephalic vein",
      collectedBy: "Sister Sunita Rao, RN",
      collectedAt: "Today, 08:20 AM",
      transportMethod: "Pneumatic Tube Station #1",
      sentAt: "Today, 08:25 AM",
      resultStatus: "Results Available",
      criticalAlert: false,
      criticalDetail: null,
      criticalCallback: null,
      resultSummary: "Poor glycemic control (HbA1c 9.1%) with elevated LDL cholesterol (142 mg/dL).",
      results: [
        { analyte: "Hemoglobin A1c (HbA1c)", value: "9.1", unit: "%", refRange: "< 5.7 (Diabetic > 6.5)", flag: "High" },
        { analyte: "Estimated Average Glucose", value: "214", unit: "mg/dL", refRange: "< 117", flag: "High" },
        { analyte: "Total Cholesterol", value: "224", unit: "mg/dL", refRange: "< 200", flag: "High" },
        { analyte: "LDL Cholesterol", value: "142", unit: "mg/dL", refRange: "< 100", flag: "High" },
        { analyte: "HDL Cholesterol", value: "44", unit: "mg/dL", refRange: "> 50", flag: "Low" },
        { analyte: "Serum Triglycerides", value: "190", unit: "mg/dL", refRange: "< 150", flag: "High" }
      ],
      previousResults: [
        { analyte: "Hemoglobin A1c (HbA1c)", value: "9.8", unit: "%", refRange: "< 5.7", flag: "High", date: "3 Months Ago" },
        { analyte: "Total Cholesterol", value: "248", unit: "mg/dL", refRange: "< 200", flag: "High", date: "3 Months Ago" },
        { analyte: "LDL Cholesterol", value: "165", unit: "mg/dL", refRange: "< 100", flag: "High", date: "3 Months Ago" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist - Central Pathology)",
      certifiedAt: "Today, 09:40 AM"
    },
    {
      id: "LAB-407",
      hospital: "Metro Health Center",
      patientId: "PT-1008",
      patientName: "Deepak Chopra",
      room: "Room 202-A",
      investigation: "Prothrombin Time (PT) & INR",
      category: "Coagulation",
      sampleType: "Venous Blood",
      tubeType: "Light Blue Top (3.2% Sodium Citrate)",
      fastingRequired: false,
      priority: "Urgent",
      doctor: "Dr. Sanjay Gupta, MD",
      department: "Cardiology",
      orderDate: "Today, 08:30 AM",
      preparationStatus: "Patient Prepared",
      preparationNotes: "Warfarin anticoagulation monitoring; strict 9:1 blood-to-anticoagulant ratio confirmed.",
      sampleStatus: "Sent to Lab",
      collectionSite: "Right median cubital vein",
      collectedBy: "Sister Sunita Rao, RN",
      collectedAt: "Today, 08:50 AM",
      transportMethod: "Biohazard Courier",
      sentAt: "Today, 09:05 AM",
      resultStatus: "In Processing",
      criticalAlert: false,
      criticalDetail: null,
      criticalCallback: null,
      resultSummary: "Specimen in automated coagulation analyzer.",
      results: [],
      previousResults: [
        { analyte: "International Normalized Ratio (INR)", value: "2.8", unit: "INR", refRange: "2.0 - 3.0", flag: "Normal", date: "Nov 21" },
        { analyte: "Prothrombin Time (PT)", value: "26.4", unit: "sec", refRange: "11.0 - 13.5", flag: "High", date: "Nov 21" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist)",
      certifiedAt: null
    },
    {
      id: "LAB-408",
      hospital: "Apollo Clinic",
      patientId: "PT-1010",
      patientName: "Manoj Bajpai",
      room: "Room 102",
      investigation: "Serum Uric Acid & Liver Function Test",
      category: "Clinical Chemistry",
      sampleType: "Venous Blood",
      tubeType: "Gold Top (SST) Gel Separator Tube",
      fastingRequired: true,
      priority: "Routine",
      doctor: "Dr. Priya Deshmukh, MD",
      department: "Internal Medicine",
      orderDate: "Today, 09:00 AM",
      preparationStatus: "Pending Prep",
      preparationNotes: "Gout flare follow-up; allopurinol therapy monitoring.",
      sampleStatus: "Pending Collection",
      collectionSite: null,
      collectedBy: null,
      collectedAt: null,
      transportMethod: "Clinic Specimen Courier",
      sentAt: null,
      resultStatus: "Pending Collection",
      criticalAlert: false,
      criticalDetail: null,
      criticalCallback: null,
      resultSummary: "Specimen draw scheduled.",
      results: [],
      previousResults: [
        { analyte: "Serum Uric Acid", value: "8.4", unit: "mg/dL", refRange: "3.5 - 7.2", flag: "High", date: "Nov 15" }
      ],
      pathologist: "Dr. Karen White, MD (Pathologist)",
      certifiedAt: null
    }
  ],

  // =========================================================================
  // WARD CENSUS & INPATIENT INFORMATION (NUR-P1-014)
  // =========================================================================
  wardInfo: [
    {
      id: "WARD-GM2",
      hospital: "City General Hospital",
      name: "Ward 2 (General Medicine)",
      section: "Inpatient Wing B (Floor 2)",
      totalBeds: 24,
      occupiedBeds: 16,
      availableBeds: 8,
      nurseToPatientRatio: "1:4 (Acute Medical)",
      chargeNurse: "Sister Sunita Rao, RN",
      onDutyResident: "Dr. Rajesh Mehta, MD",
      oxygenPorts: 24,
      suctionPorts: 24,
      telemetryBeds: 12,
      isolationRooms: 2,
      crashCartStatus: "Verified & Inspected (Daily 07:00)",
      visitingHours: "11:00 AM - 01:00 PM & 05:00 PM - 07:00 PM"
    },
    {
      id: "WARD-CARD",
      hospital: "City General Hospital",
      name: "Cardiac Ward & CCU Stepdown",
      section: "Cardiovascular Pavilion (Floor 1)",
      totalBeds: 16,
      occupiedBeds: 12,
      availableBeds: 4,
      nurseToPatientRatio: "1:3 (Cardiac Stepdown)",
      chargeNurse: "Nurse Anita Verma, RN",
      onDutyResident: "Dr. Sneha Shah, MD",
      oxygenPorts: 16,
      suctionPorts: 16,
      telemetryBeds: 16,
      isolationRooms: 1,
      crashCartStatus: "Verified & Inspected (Daily 07:00)",
      visitingHours: "12:00 PM - 01:00 PM & 06:00 PM - 07:00 PM"
    },
    {
      id: "WARD-SURG",
      hospital: "City General Hospital",
      name: "Post-Op & Surgical Ward",
      section: "Surgical Pavilion (Floor 3)",
      totalBeds: 18,
      occupiedBeds: 13,
      availableBeds: 5,
      nurseToPatientRatio: "1:4 (Post-Surgical)",
      chargeNurse: "Sister Sunita Rao, RN",
      onDutyResident: "Dr. Vikram Joshi, MD",
      oxygenPorts: 18,
      suctionPorts: 18,
      telemetryBeds: 8,
      isolationRooms: 2,
      crashCartStatus: "Verified & Inspected (Daily 07:00)",
      visitingHours: "11:00 AM - 01:00 PM & 05:00 PM - 07:00 PM"
    },
    {
      id: "WARD-PULM",
      hospital: "City General Hospital",
      name: "Ward 3 (Pulmonary & Respiratory)",
      section: "Respiratory Wing (Floor 2)",
      totalBeds: 16,
      occupiedBeds: 11,
      availableBeds: 5,
      nurseToPatientRatio: "1:4 (Respiratory Care)",
      chargeNurse: "Nurse Anita Verma, RN",
      onDutyResident: "Dr. Ananya Roy, MD",
      oxygenPorts: 16,
      suctionPorts: 16,
      telemetryBeds: 8,
      isolationRooms: 4,
      crashCartStatus: "Verified & Inspected (Daily 07:00)",
      visitingHours: "11:00 AM - 01:00 PM & 05:00 PM - 07:00 PM"
    }
  ],

  // =========================================================================
  // DISCHARGE CASES & POST-ACUTE TRANSITION CARE (NUR-P1-015)
  // =========================================================================
  discharges: [
    {
      id: "DISC-1001",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "Room 204-A",
      plannedDate: "Today, 14:00",
      status: "In Preparation",
      dischargeOrders: {
        orderId: "DO-881",
        orderingDoctor: "Dr. Rajesh Mehta, MD",
        orderDate: "Today, 09:00 AM",
        criteriaMet: true,
        destination: "Home with family support",
        dietaryOrder: "Low salt and low sugar diet (less than 2g salt/day)",
        activityOrder: "Walk as comfortable; do not lift heavy items (over 5 kg) for 1 week",
        physicianNotes: "Blood pressure is stable on oral medicines. Safe to go home."
      },
      educationChecklist: [
        { id: "e1", topic: "How to manage high blood pressure & diabetes at home", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e2", topic: "Warning signs (bad headache, chest tightness, blurry vision, dizziness)", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e3", topic: "Salt & sugar food limits", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e4", topic: "How to check blood pressure at home", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e5", topic: "Emergency phone numbers & when to come back to hospital", completed: false, verifiedBy: null }
      ],
      medicationInstructions: [
        { drug: "Amlodipine 5mg", dose: "1 tablet", route: "By mouth", frequency: "Once a day (morning)", purpose: "Blood pressure", instructions: "Take with or without food. Do not skip." },
        { drug: "Metformin 500mg", dose: "1 tablet", route: "By mouth", frequency: "Twice a day with meals", purpose: "Blood sugar", instructions: "Take with breakfast and dinner to avoid stomach upset." },
        { drug: "Atorvastatin 20mg", dose: "1 tablet", route: "By mouth", frequency: "Once a day at bedtime", purpose: "Cholesterol", instructions: "Take at night before sleep." }
      ],
      followUpAppointment: {
        appointmentId: "APT-FU-201",
        doctor: "Dr. Rajesh Mehta, MD",
        specialty: "General Medicine Clinic",
        facility: "City General Hospital - OPD Room 104",
        date: "Nov 27, 2026 (In 7 Days)",
        time: "10:30 AM",
        requiredPreLabs: "Fasting blood sugar & kidney blood test before visit",
        instructions: "Bring your home blood pressure notebook."
      },
      dischargeNotes: {
        clinicalStatus: "Awake, alert, walking on own, vitals normal.",
        departureVitals: { bp: "132/84", pulse: "74", spo2: "98%", temp: "98.4°F", pain: "0/10" },
        transportation: "Wheelchair to main lobby with spouse.",
        belongingsReturned: true,
        nurseSignature: "Sister Sunita Rao, RN",
        completedAt: null
      },
      careProgramFollowUp: {
        programName: "BP & Diabetes Home Care Plan",
        coordinator: "Sister Sunita Rao, RN",
        status: "Enrolled & Active",
        nextCheckIn: "Nov 23, 2026 (Phone call in 3 days)",
        programGoals: "Keep BP below 130/80 and fasting sugar 90-130."
      },
      homeMonitoringInstructions: {
        deviceKitIssued: "Bluetooth Cellular Blood Pressure Monitor & Continuous Glucometer",
        schedule: "Check BP twice daily (morning upon waking, evening before dinner). Check fasting BG daily.",
        targetParameters: "Target BP: SBP 120-130 mmHg, DBP 75-80 mmHg; Fasting BG 90-130 mg/dL.",
        escalationThresholds: "Notify clinic if SBP > 160 mmHg, DBP > 100 mmHg, or fasting BG > 200 mg/dL on 2 consecutive readings.",
        callCenterPhone: "+91 98765 00000 (Medora 24/7 Nurse Triage Line)"
      }
    },
    {
      id: "DISC-1002",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      room: "Room 108-B",
      plannedDate: "Tomorrow, 11:30",
      status: "In Preparation",
      dischargeOrders: {
        orderId: "DO-882",
        orderingDoctor: "Dr. Sneha Shah, MD",
        orderDate: "Today, 10:15 AM",
        criteriaMet: true,
        destination: "Home with family caregiver",
        dietaryOrder: "Low salt heart diet (less than 1.5g salt/day) & 1.5L water limit",
        activityOrder: "Light walking 15 mins twice a day; no heavy lifting",
        physicianNotes: "Heart tests are stable and improving. Safe to go home."
      },
      educationChecklist: [
        { id: "e1", topic: "Heart & stent care at home", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e2", topic: "What to do if chest pain happens", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e3", topic: "Why daily blood-thinner pills must not be skipped", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e4", topic: "Check weight every morning (watch for sudden weight gain)", completed: false, verifiedBy: null },
        { id: "e5", topic: "Activity & driving limits after going home", completed: false, verifiedBy: null }
      ],
      medicationInstructions: [
        { drug: "Aspirin 81mg", dose: "1 tablet", route: "By mouth", frequency: "Once a day with food", purpose: "Blood thinner", instructions: "Swallow whole with breakfast. Do not crush or chew." },
        { drug: "Clopidogrel 75mg", dose: "1 tablet", route: "By mouth", frequency: "Once a day (morning)", purpose: "Keep stent open", instructions: "Do not stop without asking your heart doctor." },
        { drug: "Metoprolol 25mg", dose: "1 tablet", route: "By mouth", frequency: "Once a day (morning)", purpose: "Heart rate & BP", instructions: "Check pulse before taking; hold if pulse is under 55." }
      ],
      followUpAppointment: {
        appointmentId: "APT-FU-202",
        doctor: "Dr. Sneha Shah, MD",
        specialty: "Heart Clinic",
        facility: "Heart Outpatient Suite 202",
        date: "Nov 28, 2026 (In 8 Days)",
        time: "11:00 AM",
        requiredPreLabs: "Repeat ECG & cholesterol blood test before visit",
        instructions: "Bring your daily BP and weight record sheet."
      },
      dischargeNotes: {
        clinicalStatus: "Comfortable, no chest pain, wound healing cleanly.",
        departureVitals: { bp: "124/76", pulse: "68", spo2: "99%", temp: "98.2°F", pain: "0/10" },
        transportation: "Wheelchair to family car.",
        belongingsReturned: true,
        nurseSignature: "Sister Sunita Rao, RN",
        completedAt: null
      },
      careProgramFollowUp: {
        programName: "Heart Recovery Home Care Plan",
        coordinator: "Nurse Anita Verma, RN",
        status: "Enrolled & Active",
        nextCheckIn: "Nov 22, 2026 (Phone call in 2 days)",
        programGoals: "No chest pain; take blood-thinner medicines every day."
      },
      homeMonitoringInstructions: {
        deviceKitIssued: "Digital Weight Scale & Cellular Telemetry ECG Holter Patch",
        schedule: "Weigh self every morning after voiding and before breakfast. Log BP twice daily.",
        targetParameters: "Target Weight: Baseline ± 1 kg; Target HR: 60 - 80 bpm; BP < 125/75.",
        escalationThresholds: "Notify cardiologist immediately if sudden weight gain > 1.5 kg in 48 hours or recurrent chest tightness.",
        callCenterPhone: "+91 98765 00000 (Cardiac Triage Hotline)"
      }
    },
    {
      id: "DISC-1005",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      room: "Room 112-A",
      plannedDate: "Tomorrow, 14:00",
      status: "In Preparation",
      dischargeOrders: {
        orderId: "DO-885",
        orderingDoctor: "Dr. Ananya Roy, MD",
        orderDate: "Today, 11:00 AM",
        criteriaMet: true,
        destination: "Home with oxygen machine",
        dietaryOrder: "High protein soft food (small frequent meals)",
        activityOrder: "Slow breathing exercises; short walks inside room as comfortable",
        physicianNotes: "Breathing improved. Needs 2L home oxygen. Safe to go home."
      },
      educationChecklist: [
        { id: "e1", topic: "How to use & clean your inhalers", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e2", topic: "Home oxygen safety (no smoking or open flames)", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e3", topic: "Warning signs (yellow/green mucus or harder breathing)", completed: true, verifiedBy: "Sister Sunita Rao, RN" },
        { id: "e4", topic: "Slow breathing exercises", completed: false, verifiedBy: null },
        { id: "e5", topic: "Breathing rehab clinic schedule", completed: false, verifiedBy: null }
      ],
      medicationInstructions: [
        { drug: "Formoterol / Budesonide Inhaler", dose: "2 puffs", route: "Inhaler", frequency: "Twice a day (12h apart)", purpose: "Daily breathing control", instructions: "Rinse mouth with water after use." },
        { drug: "Albuterol Inhaler", dose: "2 puffs", route: "Inhaler", frequency: "Every 4-6 hrs if needed", purpose: "Quick relief for tight breath", instructions: "Keep with you at all times." },
        { drug: "Prednisone 20mg", dose: "1 tablet", route: "By mouth", frequency: "Once a day for 5 days", purpose: "Reduce airway swelling", instructions: "Take with breakfast." }
      ],
      followUpAppointment: {
        appointmentId: "APT-FU-205",
        doctor: "Dr. Ananya Roy, MD",
        specialty: "Lung & Breathing Clinic",
        facility: "Respiratory Wing Room 305",
        date: "Dec 01, 2026 (In 10 Days)",
        time: "09:30 AM",
        requiredPreLabs: "Breathing test & chest X-ray before visit",
        instructions: "Bring all your inhalers to the visit."
      },
      dischargeNotes: {
        clinicalStatus: "Awake, breathing much better, walking with oxygen.",
        departureVitals: { bp: "128/82", pulse: "80", spo2: "94% on 2L O2", temp: "98.6°F", pain: "1/10" },
        transportation: "Wheelchair with small oxygen tank to transport van.",
        belongingsReturned: true,
        nurseSignature: "Sister Sunita Rao, RN",
        completedAt: null
      },
      careProgramFollowUp: {
        programName: "Breathing & Oxygen Home Care Plan",
        coordinator: "Nurse Anita Verma, RN",
        status: "Enrolled & Active",
        nextCheckIn: "Nov 23, 2026 (Phone call in 2 days)",
        programGoals: "Keep oxygen at 92% or higher; avoid dust and smoke."
      },
      homeMonitoringInstructions: {
        deviceKitIssued: "Continuous Finger Pulse Oximeter & Home Oxygen Concentrator (2L/min)",
        schedule: "Check resting SpO2 twice daily and after exertion. Log sputum volume and color.",
        targetParameters: "Target SpO2: 92% - 95% on 2L nasal cannula oxygen. Resting pulse < 90 bpm.",
        escalationThresholds: "Contact pulmonary clinic immediately if SpO2 drops below 88%, severe dyspnea occurs, or sputum turns yellow/green.",
        callCenterPhone: "+91 98765 00000 (Pulmonary Support Service)"
      }
    }
  ],

  // =========================================================================
  // TELEMEDICINE VIRTUAL CONSULTATIONS (NUR-P1-016)
  // =========================================================================
  telemedSessions: [
    {
      id: "TM-701",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "Room 204-A",
      doctor: "Dr. Rajesh Mehta, MD",
      doctorSpecialty: "Internal Medicine & Hypertension",
      sessionTime: "Today, 11:30 AM",
      status: "Room Ready",
      nurseInvited: true,
      invitationStatus: "Nurse Co-Host Invited & Active",
      reason: "Post-Admission Blood Pressure Review & Antihypertensive Titration",
      callDuration: "14:25",
      vitals: { bp: "136/84", pulse: "76", spo2: "98%", temp: "98.4°F", resp: "16", glucose: "154 mg/dL", pain: "0/10" },
      nursingNotes: "Patient joined consultation from bed. Dr. Mehta reviewed morning telemetry and lab panel. Verified patient taking Amlodipine 5mg OD with breakfast. No dizziness or peripheral edema reported. Advised low-salt dietary compliance.",
      educationProvided: [
        { id: "te1", topic: "Home Blood Pressure Measurement Protocol", completed: true, timestamp: "11:35 AM" },
        { id: "te2", topic: "Low-Sodium DASH Dietary Guidelines (< 2g Na/day)", completed: true, timestamp: "11:38 AM" },
        { id: "te3", topic: "Symptoms of Orthostatic Hypotension & Hydration", completed: true, timestamp: "11:42 AM" }
      ],
      doctorChatMessages: [
        { sender: "Dr. Rajesh Mehta", time: "11:31 AM", text: "Sister Sunita, please verify Rahul's resting BP and heart rate before we start." },
        { sender: "Sister Sunita Rao, RN", time: "11:32 AM", text: "Good morning Doctor. BP re-checked right arm sitting: 136/84, pulse 76 regular." },
        { sender: "Dr. Rajesh Mehta", time: "11:34 AM", text: "Excellent. I see his morning CMP creatinine normalized to 1.1 mg/dL. We can maintain current Amlodipine dose." },
        { sender: "Sister Sunita Rao, RN", time: "11:36 AM", text: "Understood Dr. Mehta. Documenting in telemedicine nursing notes." }
      ],
      summary: {
        doctorAssessment: "Hypertensive urgency successfully controlled on oral monotherapy. Target SBP < 130 mmHg achieved.",
        ordersGiven: "Continue Amlodipine 5mg PO daily. Recheck CMP in 2 weeks at outpatient clinic.",
        followUpNeeded: "7-day outpatient clinic follow-up scheduled.",
        certifiedBy: "Dr. Rajesh Mehta, MD (Digital Sign-off)"
      }
    },
    {
      id: "TM-702",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      room: "Room 108-B",
      doctor: "Dr. Sneha Shah, MD",
      doctorSpecialty: "Cardiology & Cardiac Care Unit",
      sessionTime: "Today, 02:00 PM",
      status: "Scheduled",
      nurseInvited: true,
      invitationStatus: "Nurse Co-Host Invited",
      reason: "Remote Telemetry Tachycardia Episode Review & Beta-Blocker Titration",
      callDuration: "Upcoming",
      vitals: { bp: "124/78", pulse: "82", spo2: "99%", temp: "98.2°F", resp: "16", glucose: "110 mg/dL", pain: "0/10" },
      nursingNotes: "Pre-consultation review: Telemetry showed transient sinus tachycardia (104 bpm) post-ambulation, resolved spontaneously. Patient resting comfortably.",
      educationProvided: [
        { id: "te1", topic: "Cardiac Rehab Energy Conservation Guidelines", completed: false, timestamp: null },
        { id: "te2", topic: "Pulse Palpation & Target Heart Rate Zones", completed: false, timestamp: null }
      ],
      doctorChatMessages: [
        { sender: "Dr. Sneha Shah", time: "01:45 PM", text: "Sister Sunita, I will join at 2 PM sharp. Please have her latest ECG and rhythm strip ready on screen." }
      ],
      summary: {
        doctorAssessment: "Awaiting scheduled live virtual consultation.",
        ordersGiven: "Pending cardiologist consultation.",
        followUpNeeded: "Follow-up post-consultation.",
        certifiedBy: "Dr. Sneha Shah, MD"
      }
    },
    {
      id: "TM-703",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      room: "Room 112-A",
      doctor: "Dr. Ananya Roy, MD",
      doctorSpecialty: "Pulmonology & Respiratory Care",
      sessionTime: "Today, 03:30 PM",
      status: "Scheduled",
      nurseInvited: true,
      invitationStatus: "Nurse Co-Host Invited",
      reason: "Home Oxygen Weaning Evaluation & Spirometry Review",
      callDuration: "Upcoming",
      vitals: { bp: "128/80", pulse: "78", spo2: "95% (2L O2)", temp: "98.6°F", resp: "18", glucose: "125 mg/dL", pain: "1/10" },
      nursingNotes: "Patient resting on 2L nasal cannula oxygen; room air test tolerated for 10 minutes maintaining 92% SpO2.",
      educationProvided: [
        { id: "te1", topic: "Oxygen Safety & Concentrator Maintenance", completed: true, timestamp: "Yesterday" },
        { id: "te2", topic: "Pursed-Lip Breathing Technique", completed: false, timestamp: null }
      ],
      doctorChatMessages: [
        { sender: "Dr. Ananya Roy", time: "02:15 PM", text: "Sister Sunita, please assess walking saturation on room air prior to our 3:30 PM consultation." }
      ],
      summary: {
        doctorAssessment: "Awaiting consultation.",
        ordersGiven: "Pending pulmonary review.",
        followUpNeeded: "Clinic visit in 10 days.",
        certifiedBy: "Dr. Ananya Roy, MD"
      }
    }
  ],

  // =========================================================================
  // SPECIALIST CLINICAL REFERRALS (NUR-P1-017)
  // =========================================================================
  referrals: [
    {
      id: "REF-801",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "Room 204-A",
      referringDoctor: "Dr. Rajesh Mehta, MD",
      referringDept: "Internal Medicine",
      targetSpecialty: "Clinical Nutrition & Dietetics",
      targetSpecialist: "Dr. Karen Lin, RD",
      targetFacility: "Outpatient Clinical Nutrition Pavilion Suite 202",
      priority: "Routine",
      requestDate: "Today, 09:30 AM",
      clinicalIndication: "Severe Essential Hypertension with poorly controlled Type 2 Diabetes; therapeutic lifestyle diet consultation and sodium-restricted meal planning.",
      status: "Documents Prepared",
      documents: {
        letterGenerated: true,
        letterDate: "Today, 10:15 AM",
        attachedLabs: ["Comprehensive Metabolic Panel (Today)", "HbA1c (9.1%)", "Lipid Profile"],
        summary: "48yo male with uncontrolled hypertension and Type 2 diabetes. Requires individualized sodium-restricted (< 2g/day) diabetic meal planning and patient education.",
        pdfFileName: "Referral_Letter_REF-801_Rahul_Sharma.pdf"
      },
      trackingMilestones: [
        { stage: "Referral Initiated", done: true, time: "Today, 09:30 AM", actor: "Dr. Rajesh Mehta, MD" },
        { stage: "Documents & Labs Prepared", done: true, time: "Today, 10:15 AM", actor: "Sister Sunita Rao, RN" },
        { stage: "Dispatched to Specialist", done: true, time: "Today, 10:30 AM", actor: "EHR Inter-dept Dispatch" },
        { stage: "Consultation Booked", done: false, time: null, actor: "Dietetics Scheduling" },
        { stage: "Consultation Completed", done: false, time: null, actor: null }
      ],
      appointment: {
        scheduledDate: "Nov 25, 2026",
        time: "11:00 AM",
        location: "Dietetics Clinic Room 202"
      },
      outcomeNotes: null,
      isHistory: false
    },
    {
      id: "REF-802",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      room: "Room 405-B",
      referringDoctor: "Dr. Vikram Joshi, MD",
      referringDept: "General Surgery",
      targetSpecialty: "Inpatient Physiotherapy & Mobility",
      targetSpecialist: "Mark Adams, PT (Physical Therapy Lead)",
      targetFacility: "Physical Medicine & Rehabilitation Dept",
      priority: "High",
      requestDate: "Today, 08:45 AM",
      clinicalIndication: "Post-operative cholecystectomy day 2; respiratory splinting and delayed mobilization; progressive ambulation and chest physiotherapy protocol required.",
      status: "Consult Scheduled",
      documents: {
        letterGenerated: true,
        letterDate: "Today, 09:15 AM",
        attachedLabs: ["Post-op Renal Function Panel", "Surgical Incision Assessment"],
        summary: "Post-operative ambulation assistance, deep breathing incentive spirometry, and posture retraining.",
        pdfFileName: "Referral_Letter_REF-802_Neha_Mehta.pdf"
      },
      trackingMilestones: [
        { stage: "Referral Initiated", done: true, time: "Today, 08:45 AM", actor: "Dr. Vikram Joshi, MD" },
        { stage: "Documents & Labs Prepared", done: true, time: "Today, 09:15 AM", actor: "Sister Sunita Rao, RN" },
        { stage: "Dispatched to Specialist", done: true, time: "Today, 09:20 AM", actor: "EHR Inter-dept Dispatch" },
        { stage: "Consultation Booked", done: true, time: "Today, 10:00 AM", actor: "PT Scheduling" },
        { stage: "Consultation Completed", done: false, time: null, actor: null }
      ],
      appointment: {
        scheduledDate: "Today",
        time: "02:30 PM",
        location: "Bedside (Room 405-B)"
      },
      outcomeNotes: null,
      isHistory: false
    },
    {
      id: "REF-803",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      room: "Room 108-B",
      referringDoctor: "Dr. Sneha Shah, MD",
      referringDept: "Cardiology",
      targetSpecialty: "Electrophysiology & Arrhythmia Service",
      targetSpecialist: "Dr. Sanjay Roy, MD",
      targetFacility: "Cardiac Arrhythmia Center - Suite 401",
      priority: "Urgent",
      requestDate: "Today, 11:00 AM",
      clinicalIndication: "Post-PCI transient tachycardia episodes and ST telemetry variability; urgent evaluation for electrophysiology study and Holter correlation.",
      status: "Pending Documentation",
      documents: {
        letterGenerated: false,
        letterDate: null,
        attachedLabs: ["STAT Troponin T (185 ng/L)", "12-Lead ECG Strip", "CK-MB"],
        summary: "Cardiology consult requested for transient arrhythmia and telemetry spikes post-angioplasty.",
        pdfFileName: null
      },
      trackingMilestones: [
        { stage: "Referral Initiated", done: true, time: "Today, 11:00 AM", actor: "Dr. Sneha Shah, MD" },
        { stage: "Documents & Labs Prepared", done: false, time: null, actor: "Sister Sunita Rao, RN" },
        { stage: "Dispatched to Specialist", done: false, time: null, actor: null },
        { stage: "Consultation Booked", done: false, time: null, actor: null },
        { stage: "Consultation Completed", done: false, time: null, actor: null }
      ],
      appointment: null,
      outcomeNotes: null,
      isHistory: false
    },
    {
      id: "REF-799",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      room: "Room 204-A",
      referringDoctor: "Dr. Rajesh Mehta, MD",
      referringDept: "Internal Medicine",
      targetSpecialty: "Ophthalmology / Diabetic Retinopathy Screening",
      targetSpecialist: "Dr. Anita Desai, MD",
      targetFacility: "Eye Institute Suite 102",
      priority: "Routine",
      requestDate: "2026-11-10 10:00 AM",
      clinicalIndication: "Annual diabetic fundus and dilated retinal screening for Type 2 diabetic patient.",
      status: "Completed",
      documents: {
        letterGenerated: true,
        letterDate: "2026-11-10 11:00 AM",
        attachedLabs: ["Fasting Blood Glucose", "HbA1c"],
        summary: "Annual diabetic eye exam. Fundus exam showed mild non-proliferative retinopathy without macular edema.",
        pdfFileName: "Referral_Letter_REF-799_Rahul_Sharma.pdf"
      },
      trackingMilestones: [
        { stage: "Referral Initiated", done: true, time: "2026-11-10 10:00 AM", actor: "Dr. Rajesh Mehta, MD" },
        { stage: "Documents & Labs Prepared", done: true, time: "2026-11-10 11:00 AM", actor: "Sister Sunita Rao, RN" },
        { stage: "Dispatched to Specialist", done: true, time: "2026-11-10 11:15 AM", actor: "EHR Dispatch" },
        { stage: "Consultation Booked", done: true, time: "2026-11-12 09:00 AM", actor: "Eye Clinic" },
        { stage: "Consultation Completed", done: true, time: "2026-11-15 02:00 PM", actor: "Dr. Anita Desai, MD" }
      ],
      appointment: {
        scheduledDate: "2026-11-15",
        time: "02:00 PM",
        location: "Eye Institute Suite 102"
      },
      outcomeNotes: "Consultation completed. Mild non-proliferative diabetic retinopathy noted. No active laser therapy required. Re-evaluate in 12 months.",
      isHistory: true
    },
    {
      id: "REF-798",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Verma",
      room: "Room 214-A",
      referringDoctor: "Dr. Rajesh Mehta, MD",
      referringDept: "Internal Medicine",
      targetSpecialty: "Orthopedic Surgery & Joint Preservation",
      targetSpecialist: "Dr. Vikram Joshi, MD",
      targetFacility: "Orthopedic Pavilion Suite 301",
      priority: "Routine",
      requestDate: "2026-11-05 09:00 AM",
      clinicalIndication: "Right knee osteoarthritis; evaluation for intra-articular hyaluronic acid injection.",
      status: "Completed",
      documents: {
        letterGenerated: true,
        letterDate: "2026-11-05 10:00 AM",
        attachedLabs: ["Knee X-ray Weight-Bearing AP & Lateral"],
        summary: "Evaluation for conservative management of right knee osteoarthritis.",
        pdfFileName: "Referral_Letter_REF-798_Amit_Verma.pdf"
      },
      trackingMilestones: [
        { stage: "Referral Initiated", done: true, time: "2026-11-05 09:00 AM", actor: "Dr. Rajesh Mehta, MD" },
        { stage: "Documents & Labs Prepared", done: true, time: "2026-11-05 10:00 AM", actor: "Sister Sunita Rao, RN" },
        { stage: "Dispatched to Specialist", done: true, time: "2026-11-05 10:30 AM", actor: "EHR Dispatch" },
        { stage: "Consultation Booked", done: true, time: "2026-11-06 11:00 AM", actor: "Ortho Clinic" },
        { stage: "Consultation Completed", done: true, time: "2026-11-08 03:00 PM", actor: "Dr. Vikram Joshi, MD" }
      ],
      appointment: {
        scheduledDate: "2026-11-08",
        time: "03:00 PM",
        location: "Orthopedic Pavilion Suite 301"
      },
      outcomeNotes: "Consultation completed. Knee injection performed with good immediate symptom relief. Patient enrolled in home quadriceps strengthening exercises.",
      isHistory: true
    }
  ],

  // 15 Nursing Tasks (City General & Medora)
  tasks: [
    { id: "TSK-201", hospital: "City General Hospital", patientId: "PT-1001", patientName: "Rahul Sharma", title: "Record BP & Assess Headache", priority: "High", assignedBy: "Dr. Rajesh Mehta", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 10:00 AM (Overdue)", status: "Overdue", category: "Vitals", notes: "Patient reported mild occipital throbbing. Immediate BP re-check required.", consentRestricted: false, startedAt: null, completedAt: null },
    { id: "TSK-202", hospital: "City General Hospital", patientId: "PT-1002", patientName: "Priya Patel", title: "Continuous SpO2 & ECG Lead Check", priority: "High", assignedBy: "Dr. Sneha Shah", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 10:15 AM", status: "Accepted", category: "Monitoring", notes: "Check telemetry electrodes for skin irritation.", consentRestricted: true, startedAt: null, completedAt: null },
    { id: "TSK-203", hospital: "City General Hospital", patientId: "PT-1004", patientName: "Neha Mehta", title: "Surgical Dressing & Wound Inspection", priority: "Medium", assignedBy: "Dr. Vikram Joshi", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 11:30 AM", status: "In Progress", category: "Wound Care", notes: "Inspect distal incision for drainage or erythema.", consentRestricted: false, startedAt: "11:15 AM", completedAt: null },
    { id: "TSK-204", hospital: "City General Hospital", patientId: "PT-1003", patientName: "Amit Shah", title: "Administer Bronchodilator Nebulization", priority: "High", assignedBy: "Dr. Anita Patel", assignedTo: "Unassigned", dueDate: "Today, 11:45 AM", status: "Pending", category: "Medication", notes: "Monitor post-nebulization pulse rate and peak flow.", consentRestricted: false, startedAt: null, completedAt: null },
    { id: "TSK-205", hospital: "City General Hospital", patientId: "PT-1006", patientName: "Arjun Mehta", title: "Aseptic Wound Dressing & Drainage Check", priority: "Medium", assignedBy: "Dr. Vikram Joshi", assignedTo: "Unassigned", dueDate: "Today, 12:15 PM", status: "Pending", category: "Wound Care", notes: "Sterile technique; inspect cellulitis margins.", consentRestricted: false, startedAt: null, completedAt: null },
    { id: "TSK-206", hospital: "City General Hospital", patientId: "PT-1005", patientName: "Kavita Desai", title: "Peak Expiratory Flow Measurement", priority: "Normal", assignedBy: "Dr. Rajesh Mehta", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 01:00 PM", status: "Accepted", category: "Vitals", notes: "Record 3 peak flow trials and chart highest value.", consentRestricted: false, startedAt: null, completedAt: null },
    { id: "TSK-207", hospital: "City General Hospital", patientId: "PT-1007", patientName: "Riya Shah", title: "Medication Reconciliation & Education", priority: "Normal", assignedBy: "Dr. Sneha Shah", assignedTo: "Unassigned", dueDate: "Today, 01:30 PM", status: "Pending", category: "Comfort", notes: "Review antiplatelet therapy adherence with patient.", consentRestricted: false, startedAt: null, completedAt: null },
    { id: "TSK-208", hospital: "City General Hospital", patientId: "PT-1008", patientName: "Mehul Patel", title: "Assisted Ambulation & Gait Training", priority: "Medium", assignedBy: "Dr. Vikram Joshi", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 02:00 PM", status: "Completed", category: "Mobility", notes: "Walked 40 meters with rolling walker safely without dizziness.", consentRestricted: false, startedAt: "01:45 PM", completedAt: "02:10 PM", completedBy: "Sister Sunita Rao, RN" },
    { id: "TSK-209", hospital: "City General Hospital", patientId: "PT-1009", patientName: "Sunita Verma", title: "Monitor IV Iron Infusion Site", priority: "Normal", assignedBy: "Dr. Rajesh Mehta", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 02:30 PM", status: "Completed", category: "Medication", notes: "Site patent, no extravasation or phlebitis observed.", consentRestricted: false, startedAt: "02:15 PM", completedAt: "02:40 PM", completedBy: "Sister Sunita Rao, RN" },
    { id: "TSK-210", hospital: "City General Hospital", patientId: "PT-1010", patientName: "Vikram Malhotra", title: "12-Lead Rhythm Strip Verification", priority: "High", assignedBy: "Dr. Sneha Shah", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 03:00 PM", status: "In Progress", category: "Monitoring", notes: "Confirm ventricular rate is within 70-90 bpm.", consentRestricted: false, startedAt: "02:50 PM", completedAt: null },
    { id: "TSK-211", hospital: "City General Hospital", patientId: "PT-1011", patientName: "Ananya Sen", title: "Repeat Platelet Count Phlebotomy", priority: "High", assignedBy: "Dr. Anita Patel", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 03:30 PM", status: "Completed", category: "Laboratory", notes: "Sent purple top tube to hematology analyzer.", consentRestricted: false, startedAt: "03:15 PM", completedAt: "03:35 PM", completedBy: "Sister Sunita Rao, RN" },
    { id: "TSK-212", hospital: "City General Hospital", patientId: "PT-1012", patientName: "Rajesh Gupta", title: "Post-Meal Epigastric Pain Assessment", priority: "Normal", assignedBy: "Dr. Rajesh Mehta", assignedTo: "Sister Sunita Rao, RN", dueDate: "Today, 04:00 PM", status: "Completed", category: "Comfort", notes: "Patient reported zero post-prandial pain.", consentRestricted: false, startedAt: "03:45 PM", completedAt: "04:05 PM", completedBy: "Sister Sunita Rao, RN" }
  ],

  // Critical & High-Priority Patient Emergency Alerts (NUR-P1-024)
  criticalAlerts: [
    {
      id: "ALT-501",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 / Bed 204-A",
      alertType: "Hypertensive Crisis (BP 168/98 mmHg)",
      severity: "Critical",
      vitalsBreach: "BP: 168/98 mmHg | MAP: 121 mmHg | HR: 92 bpm",
      description: "Systolic reading 168 mmHg exceeds hypertensive threshold. Patient reports acute occipital throbbing and lightheadedness.",
      time: "12 mins ago",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    },
    {
      id: "ALT-502",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      ward: "Cardiac Ward / Bed 105-B",
      alertType: "Telemetry SpO2 Desaturation (88%)",
      severity: "Critical",
      vitalsBreach: "SpO2: 88% on room air | RR: 26/min | HR: 108 bpm",
      description: "Acute oxygen desaturation to 88% and tachypnea. Continuous telemetry indicates impending respiratory compromise.",
      time: "24 mins ago",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    },
    {
      id: "ALT-503",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 / Bed 301-A",
      alertType: "Ventricular Tachycardia Run (138 bpm)",
      severity: "Urgent",
      vitalsBreach: "HR: 138 bpm (Non-sustained VT 6 beats) | BP: 112/74 mmHg",
      description: "Telemetry rhythm strip captured run of wide-complex ventricular tachycardia. Patient conscious, denies syncope or chest tightness.",
      time: "38 mins ago",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    },
    {
      id: "ALT-504",
      hospital: "Medora Medical Center",
      patientId: "PT-1006",
      patientName: "Vikram Malhotra",
      ward: "Stepdown ICU / Bed 102-B",
      alertType: "Severe Post-Op Hypotension (84/52 mmHg)",
      severity: "Critical",
      vitalsBreach: "BP: 84/52 mmHg | MAP: 62 mmHg | HR: 116 bpm | Shock Index: 1.38",
      description: "Acute blood pressure drop following vascular intervention. Rapid fluid challenge initiated; immediate clinical evaluation required.",
      time: "9 mins ago",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    },
    {
      id: "ALT-505",
      hospital: "Medora Medical Center",
      patientId: "PT-1007",
      patientName: "Sunita Verma",
      ward: "Ward 1 / Bed 104-A",
      alertType: "Severe Symptomatic Hypoglycemia (48 mg/dL)",
      severity: "Urgent",
      vitalsBreach: "Blood Glucose: 48 mg/dL | Diaphoresis & Tremors present",
      description: "Capillary glucose 48 mg/dL post morning subcutaneous insulin. 15g fast-acting oral glucose administered; urgent re-check in progress.",
      time: "19 mins ago",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    },
    {
      id: "ALT-506",
      hospital: "Medora Medical Center",
      patientId: "PT-1008",
      patientName: "David Miller",
      ward: "Trauma Observation / Bed 201-A",
      alertType: "Acute Respiratory Distress (RR 32/min, SpO2 90%)",
      severity: "Critical",
      vitalsBreach: "RR: 32/min | SpO2: 90% | Accessory muscle use noted",
      description: "Sudden onset dyspnea with bilateral wheezing and intercostal retractions noted during nursing rounds.",
      time: "27 mins ago",
      acknowledged: false,
      escalated: false,
      escalatedTo: null,
      escalationChannel: null
    }
  ],

  // Recent Emergency Alert Audit History (NUR-P1-024)
  alertHistory: [
    {
      id: "HIST-901",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 / Bed 204-A",
      alertType: "Abnormal Blood Pressure",
      priority: "Critical",
      timestamp: "Today, 07:45 AM",
      status: "Acknowledged",
      handledBy: "Sarah Johnson, RN",
      physician: "Dr. Rajesh Mehta",
      escalationPathway: "Direct Bedside Review",
      description: "Systolic reading 168 mmHg exceeds hypertensive safety threshold (Target: < 140/90).",
      notes: "Patient rested in semi-fowler position. Re-check scheduled for 08:30 AM per protocol."
    },
    {
      id: "HIST-902",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      ward: "Cardiac Ward / Bed 105-B",
      alertType: "Telemetry SpO2 Desaturation",
      priority: "Critical",
      timestamp: "Today, 07:15 AM",
      status: "Escalated",
      handledBy: "Sarah Johnson, RN",
      physician: "Dr. Sneha Shah",
      escalationPathway: "STAT Pager (Beep & Alpha)",
      description: "SpO2 desaturation to 92% with resting pulse 104 bpm detected via continuous telemetry monitoring.",
      notes: "Attending cardiologist Dr. Sneha Shah paged. Supplemental O2 titrated to 2L via nasal cannula."
    },
    {
      id: "HIST-903",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 / Bed 301-A",
      alertType: "Post-Op Bronchospasm",
      priority: "High",
      timestamp: "Yesterday, 04:30 PM",
      status: "Resolved",
      handledBy: "Michael Chang, RN",
      physician: "Dr. Anita Patel",
      escalationPathway: "Rapid Response Call",
      description: "Expiratory wheezing and acute shortness of breath noted 3 hours post laparoscopic cholecystectomy.",
      notes: "Duoneb nebulization delivered per standing orders. SpO2 normalized to 99% on room air."
    },
    {
      id: "HIST-904",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Post-Op / Bed 202-B",
      alertType: "Post-Op Pain Spike (VAS 7/10)",
      priority: "Moderate",
      timestamp: "Yesterday, 02:15 PM",
      status: "Resolved",
      handledBy: "Sarah Johnson, RN",
      physician: "Dr. Vikram Joshi",
      escalationPathway: "Secure Nurse-MD Chat",
      description: "Severe breakthrough surgical site discomfort reported upon turning in bed.",
      notes: "IV acetaminophen 1g administered as charted. Follow-up pain score reduced to 2/10 at 45 mins."
    },
    {
      id: "HIST-905",
      hospital: "Medora Medical Center",
      patientId: "PT-1006",
      patientName: "Vikram Malhotra",
      ward: "Stepdown ICU / Bed 102-B",
      alertType: "Acute Post-Op Bleed / Hypotension",
      priority: "Critical",
      timestamp: "Today, 06:20 AM",
      status: "Escalated",
      handledBy: "Sarah Johnson, RN",
      physician: "Dr. Ananya Roy",
      escalationPathway: "Code Team Dispatch",
      description: "Surgical drain output increased 180ml serosanguinous fluid in 1 hour; BP 88/54 mmHg.",
      notes: "Dr. Ananya Roy paged stat; crossmatch requested and bedside ultrasound completed."
    },
    {
      id: "HIST-906",
      hospital: "Medora Medical Center",
      patientId: "PT-1007",
      patientName: "Sunita Verma",
      ward: "Ward 1 / Bed 104-A",
      alertType: "Diabetic Hypoglycemic Episode",
      priority: "High",
      timestamp: "Yesterday, 11:30 PM",
      status: "Resolved",
      handledBy: "Sister Sunita Rao, RN",
      physician: "Dr. David Kim",
      escalationPathway: "Direct Phone Call",
      description: "Blood glucose 54 mg/dL during midnight vitals check. Patient awake, alert.",
      notes: "Administered 4 oz apple juice with graham crackers. Repeat blood glucose 98 mg/dL at 15 mins."
    }
  ],

  // Notifications
    // Time-Relevant Urgency-Routed Notifications Feed (NUR-P1-019)
  notifications: [
    {
      id: "NOT-701",
      hospital: "City General Hospital",
      category: "New Task Assigned",
      type: "New Task Assigned",
      title: "New Task Assigned",
      desc: "Dr. Rajesh Mehta ordered STAT Task: Orthostatic vitals and 30-min post-titration telemetry for Rahul Sharma (Bed 204-A).",
      time: "4 mins ago",
      timestamp: "2026-11-30T10:26:00",
      priority: "High",
      critical: false,
      unread: true,
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Bedside Nurse)",
      escalationTimer: "26 mins remaining before charge nurse review",
      consentRestricted: false,
      actionTarget: "tasks",
      actionLabel: "View Task Details"
    },
    {
      id: "NOT-702",
      hospital: "City General Hospital",
      category: "Medication Due",
      type: "Medication Due",
      title: "Medication Due",
      desc: "Scheduled dose of Amlodipine 5mg Oral due at 10:30 AM for Rahul Sharma (Bed 204-A). eMAR admin window active.",
      time: "12 mins ago",
      timestamp: "2026-11-30T10:18:00",
      priority: "High",
      critical: false,
      unread: true,
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      escalationPolicyId: "ESC-POL-03",
      escalationPolicyName: "Medication Administration Timed Windows",
      escalationTier: "Tier 1 (Administering Nurse)",
      escalationTimer: "18 mins remaining -> Tier 2 Pharmacy Alert",
      consentRestricted: false,
      actionTarget: "medication",
      actionLabel: "Administer in eMAR"
    },
    {
      id: "NOT-703",
      hospital: "City General Hospital",
      category: "Vital Signs Due",
      type: "Vital Signs Due",
      title: "Vital Signs Due",
      desc: "Q4H respiratory vitals, SpO2 spot check, and pain score assessment due for Amit Shah (Bed 301-A).",
      time: "25 mins ago",
      timestamp: "2026-11-30T10:05:00",
      priority: "Normal",
      critical: false,
      unread: true,
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 (Pulmonary) / 301-A",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Assigned Care Team)",
      escalationTimer: "Due in 35 mins",
      consentRestricted: false,
      actionTarget: "vitals",
      actionLabel: "Record Vitals"
    },
    {
      id: "NOT-704",
      hospital: "City General Hospital",
      category: "Laboratory Request",
      type: "Laboratory Request",
      title: "Laboratory Request",
      desc: "STAT Order: High-sensitivity Troponin-I and arterial blood gas (ABG) panel requisitioned for Vikram Malhotra (Bed 206-B).",
      time: "6 mins ago",
      timestamp: "2026-11-30T10:24:00",
      priority: "Critical",
      critical: true,
      unread: true,
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      ward: "Ward 2 (Male) / 206-B",
      escalationPolicyId: "ESC-POL-02",
      escalationPolicyName: "Stat Laboratory & Imaging Orders",
      escalationTier: "Tier 1 (Primary Nurse & Phlebotomist)",
      escalationTimer: "9 mins remaining before Tier 2 Supervisor escalation",
      consentRestricted: false,
      actionTarget: "laboratory",
      actionLabel: "Collect Specimen"
    },
    {
      id: "NOT-705",
      hospital: "City General Hospital",
      category: "Imaging Request",
      type: "Imaging Request",
      title: "Imaging Request",
      desc: "Urgent Radiology Request: Portable Bedside Chest X-Ray (AP View) ordered for Amit Shah (Bed 301-A) by Pulmonology.",
      time: "32 mins ago",
      timestamp: "2026-11-30T09:58:00",
      priority: "High",
      critical: false,
      unread: true,
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 (Pulmonary) / 301-A",
      escalationPolicyId: "ESC-POL-02",
      escalationPolicyName: "Stat Laboratory & Imaging Orders",
      escalationTier: "Tier 1 (Primary Nurse)",
      escalationTimer: "28 mins remaining before Radiology dispatch escalation",
      consentRestricted: false,
      actionTarget: "imaging",
      actionLabel: "View Requisition"
    },
    {
      id: "NOT-706",
      hospital: "City General Hospital",
      category: "Patient Admission",
      type: "Patient Admission",
      title: "Patient Admission",
      desc: "Emergency Department acute transfer arriving: Neha Mehta assigned to Post-Op Ward (Bed 202-B). Bed verified, intake pending.",
      time: "45 mins ago",
      timestamp: "2026-11-30T09:45:00",
      priority: "High",
      critical: false,
      unread: false,
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Ward 1 (Female) / 202-B",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Bedside Nurse)",
      escalationTimer: "Intake checklist pending (SLA: 60 mins)",
      consentRestricted: false,
      actionTarget: "admissions",
      actionLabel: "Open Admission Dossier"
    },
    {
      id: "NOT-707",
      hospital: "City General Hospital",
      category: "Patient Discharge",
      type: "Patient Discharge",
      title: "Patient Discharge",
      desc: "Attending physician discharge clearance signed for Rahul Sharma (Bed 204-A). Complete discharge instructions & meds review.",
      time: "1 hour ago",
      timestamp: "2026-11-30T09:30:00",
      priority: "Normal",
      critical: false,
      unread: false,
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Assigned Nurse)",
      escalationTimer: "Discharge lounge dispatch at 02:00 PM",
      consentRestricted: false,
      actionTarget: "discharge",
      actionLabel: "Launch Discharge Support"
    },
    {
      id: "NOT-708",
      hospital: "City General Hospital",
      category: "New Message",
      type: "New Message",
      title: "New Message",
      desc: "Dr. Sneha Shah (Endocrinologist) sent secure clinical message: 'Please verify morning glucose and hold morning insulin glargine if < 110.'",
      time: "18 mins ago",
      timestamp: "2026-11-30T10:12:00",
      priority: "High",
      critical: false,
      unread: true,
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Bedside Nurse)",
      escalationTimer: "Response requested",
      consentRestricted: false,
      actionTarget: "messages",
      actionLabel: "Open Secure Chat"
    },
    {
      id: "NOT-709",
      hospital: "City General Hospital",
      category: "Appointment Updates",
      type: "Appointment Updates",
      title: "Appointment Updates",
      desc: "Cardiology consult appointment for Rahul Sharma rescheduled from 10:00 AM to 11:30 AM by Clinical Scheduling.",
      time: "50 mins ago",
      timestamp: "2026-11-30T09:40:00",
      priority: "Normal",
      critical: false,
      unread: false,
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Care Team)",
      escalationTimer: "Schedule reconciled",
      consentRestricted: false,
      actionTarget: "appointments",
      actionLabel: "View Appointments Queue"
    },
    {
      id: "NOT-710",
      hospital: "City General Hospital",
      category: "RPM Alert",
      type: "RPM Alert",
      title: "RPM Alert",
      desc: "Continuous BLE pulse oximeter registered nocturnal desaturation below 92% (recorded 90% SpO2 on room air).",
      maskedDesc: "🔒 [Clinical telemetry and oxygen saturation details masked per Patient Consent Directive #CD-902. Authorized clinical break-glass or explicit clearance required to unmask.]",
      time: "3 mins ago",
      timestamp: "2026-11-30T10:27:00",
      priority: "Critical",
      critical: true,
      unread: true,
      patientId: "PT-1002",
      patientName: "Priya Patel",
      ward: "Ward 1 (Female) / 108-B",
      escalationPolicyId: "ESC-POL-01",
      escalationPolicyName: "Stat Clinical Alarms & Telemetry Desaturation",
      escalationTier: "Tier 1 (Primary Bedside Nurse)",
      escalationTimer: "2 mins remaining before Tier 2 Charge Nurse escalation",
      consentRestricted: true,
      restrictedCategory: "External Telemetry & Sensitive Notes",
      actionTarget: "rpm",
      actionLabel: "Review Telemetry / Break-Glass"
    },
    {
      id: "NOT-711",
      hospital: "City General Hospital",
      category: "Care Program Alert",
      type: "Care Program Alert",
      title: "Care Program Alert",
      desc: "Cardiometabolic Care Program adherence target achieved (92% goal attainment). Scheduled weekly review logged.",
      time: "1 hour 15 mins ago",
      timestamp: "2026-11-30T09:15:00",
      priority: "Normal",
      critical: false,
      unread: false,
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Care Coordinator)",
      escalationTimer: "Logged in Care Plan",
      consentRestricted: false,
      actionTarget: "care-plans",
      actionLabel: "View Care Plan"
    },
    {
      id: "NOT-712",
      hospital: "City General Hospital",
      category: "Escalation Alert",
      type: "Escalation Alert",
      title: "Escalation Alert",
      desc: "⚠️ Tier 2 Charge Nurse Escalation Active: STAT Cardiac Troponin-I order unacknowledged > 15 minutes. Supervisor dispatch broadcast sent to Unit 2.",
      time: "Just now",
      timestamp: "2026-11-30T10:29:00",
      priority: "Critical",
      critical: true,
      unread: true,
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      ward: "Ward 2 (Male) / 206-B",
      escalationPolicyId: "ESC-POL-02",
      escalationPolicyName: "Stat Laboratory & Imaging Orders",
      escalationTier: "Tier 2 (Nursing Supervisor & Lab Liaison)",
      escalationTimer: "Tier 2 Active (Auto-escalation occurred at 10:28 AM)",
      consentRestricted: false,
      actionTarget: "escalation",
      actionLabel: "Acknowledge Escalation"
    },
    {
      id: "NOT-713",
      hospital: "City General Hospital",
      category: "Consent Approval Alert",
      type: "Consent Approval Alert",
      title: "Consent Approval Alert",
      desc: "Institutional Privacy Committee approved emergency telemetry monitoring clearance under Consent Directive CD-902-AMEND.",
      time: "20 mins ago",
      timestamp: "2026-11-30T10:10:00",
      priority: "High",
      critical: false,
      unread: true,
      patientId: "PT-1002",
      patientName: "Priya Patel",
      ward: "Ward 1 (Female) / 108-B",
      escalationPolicyId: "ESC-POL-04",
      escalationPolicyName: "Routine Orders & Care Coordination",
      escalationTier: "Tier 1 (Bedside Nurse)",
      escalationTimer: "Directive updated",
      consentRestricted: false,
      actionTarget: "consent",
      actionLabel: "Inspect Consent Directives"
    },
    {
      id: "NOT-714",
      hospital: "City General Hospital",
      category: "RPM Alert",
      type: "RPM Alert",
      title: "RPM Alert",
      desc: "Continuous ECG monitor flagged paroxysmal sinus tachycardia (114 bpm) during ambulation for Vikram Malhotra (Bed 206-B).",
      time: "15 mins ago",
      timestamp: "2026-11-30T10:15:00",
      priority: "High",
      critical: false,
      unread: true,
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      ward: "Ward 2 (Male) / 206-B",
      escalationPolicyId: "ESC-POL-01",
      escalationPolicyName: "Stat Clinical Alarms & Telemetry Desaturation",
      escalationTier: "Tier 1 (Bedside Nurse)",
      escalationTimer: "15m monitoring window active",
      consentRestricted: false,
      actionTarget: "rpm",
      actionLabel: "Inspect Telemetry Strip"
    }
  ],

  // Institutional Clinical Escalation Policies (NUR-P1-019 Acceptance Criteria)
  escalationPolicies: [
    {
      id: "ESC-POL-01",
      name: "Stat Clinical Alarms & Telemetry Desaturation",
      priority: "Critical",
      description: "Real-time alerts for severe physiological deterioration (SpO2 < 90%, HR > 140 or < 40, MAP < 60 mmHg).",
      tier1: { role: "Primary Bedside Nurse", timeoutMinutes: 3, dispatchChannel: "Audible High-Pitch Tone + Visual Strobe + Wearable Vibrate" },
      tier2: { role: "Charge Nurse / Sister-in-Charge", timeoutMinutes: 7, dispatchChannel: "Department Broadcast Pager + VoIP Auto-Call" },
      tier3: { role: "Rapid Response Team (RRT) & Attending Physician", timeoutMinutes: 15, dispatchChannel: "Hospital-wide Code Blue / MET Chime + Automated Overhead Announcement" },
      autoEscalate: true
    },
    {
      id: "ESC-POL-02",
      name: "Stat Laboratory & Imaging Orders",
      priority: "Critical",
      description: "Critical lab requests (Troponin, ABG, Potassium) and emergent imaging (Stat CT / Chest X-Ray).",
      tier1: { role: "Primary Nurse & Phlebotomist", timeoutMinutes: 15, dispatchChannel: "Nurse Workstation Badge & High Priority Notification Banner" },
      tier2: { role: "Nursing Supervisor & Lab Liaison", timeoutMinutes: 30, dispatchChannel: "Supervisor Pager & Escalation SMS" },
      tier3: { role: "Department Head / Chief Medical Officer", timeoutMinutes: 60, dispatchChannel: "Clinical Variance Incident Report" },
      autoEscalate: true
    },
    {
      id: "ESC-POL-03",
      name: "Medication Administration Timed Windows",
      priority: "High",
      description: "Timed and critical antibiotic / cardiac / insulin dose administration windows.",
      tier1: { role: "Administering Nurse", timeoutMinutes: 30, dispatchChannel: "eMAR Scheduled Dose Reminder & Mobile Alert" },
      tier2: { role: "Clinical Pharmacist & Unit Sister", timeoutMinutes: 45, dispatchChannel: "Missed Dose Discrepancy Alert" },
      tier3: { role: "Attending Physician", timeoutMinutes: 60, dispatchChannel: "Electronic Physician Order Renewal Notice" },
      autoEscalate: true
    },
    {
      id: "ESC-POL-04",
      name: "Routine Orders & Care Coordination",
      priority: "Normal",
      description: "General nursing tasks, vitals due, care program updates, and appointment scheduling.",
      tier1: { role: "Assigned Care Team", timeoutMinutes: 120, dispatchChannel: "In-Portal Notification Feed" },
      tier2: { role: "Shift Handover Log", timeoutMinutes: 240, dispatchChannel: "Shift Handover Dashboard Tag" },
      tier3: { role: "Ward Unit Manager", timeoutMinutes: 480, dispatchChannel: "End-of-Shift Exception Report" },
      autoEscalate: false
    }
  ],

  // Patient Consent Directives (NUR-P1-020)
  // Structured Consent Authorization Records (Matching Reference Consent Management Layout)
  // Scheduled Patient Appointments (Today, Upcoming & Past)
  appointments: [
    {
      id: "APT-301",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      date: "2026-11-20",
      time: "08:30 AM",
      doctor: "Dr. Rajesh Mehta",
      doctorRole: "Senior Physician",
      department: "General Medicine",
      consultationType: "Follow-up Consultation",
      status: "Confirmed"
    },
    {
      id: "APT-302",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      date: "2026-11-20",
      time: "09:15 AM",
      doctor: "Dr. Sneha Shah",
      doctorRole: "Cardiologist",
      department: "Cardiology",
      consultationType: "Post-MI Cardiac Review",
      status: "Scheduled"
    },
    {
      id: "APT-303",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      date: "2026-11-20",
      time: "10:00 AM",
      doctor: "Dr. Anita Roy",
      doctorRole: "Consultant",
      department: "General Medicine",
      consultationType: "Pre-Consult Triage",
      status: "Confirmed"
    },
    {
      id: "APT-304",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      date: "2026-11-20",
      time: "11:00 AM",
      doctor: "Dr. Rajesh Mehta",
      doctorRole: "Pulmonology Lead",
      department: "Pulmonology",
      consultationType: "Respiratory Assessment",
      status: "Scheduled"
    },
    {
      id: "APT-305",
      hospital: "City General Hospital",
      patientId: "PT-1007",
      patientName: "Sunita Rao",
      date: "2026-11-22",
      time: "02:30 PM",
      doctor: "Dr. Sneha Shah",
      doctorRole: "Cardiologist",
      department: "Cardiology",
      consultationType: "Telemetry Follow-up",
      status: "Upcoming"
    },
    {
      id: "APT-306",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      date: "2026-11-18",
      time: "09:00 AM",
      doctor: "Dr. Vikram Desai",
      doctorRole: "Attending Surgeon",
      department: "Surgery",
      consultationType: "Post-Op Wound Check",
      status: "Completed"
    },
    {
      id: "APT-401",
      hospital: "Medora Medical Center",
      patientId: "PT-1013",
      patientName: "Rohan Verma",
      date: "2026-11-20",
      time: "09:30 AM",
      doctor: "Dr. Ananya Roy",
      doctorRole: "Critical Care MD",
      department: "Stepdown ICU",
      consultationType: "Hemodynamic Review",
      status: "Confirmed"
    },
    {
      id: "APT-402",
      hospital: "Medora Medical Center",
      patientId: "PT-1014",
      patientName: "Anjali Nair",
      date: "2026-11-23",
      time: "11:15 AM",
      doctor: "Dr. Ananya Roy",
      doctorRole: "Critical Care MD",
      department: "Cardiology",
      consultationType: "Follow-up Visit",
      status: "Upcoming"
    }
  ],

  consentRecords: [
    {
      id: "CNS-101",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      consentType: "General Healthcare Treatment Consent",
      relatedService: "General Inpatient Care — Ward 2",
      requestedDate: "2026-11-18",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      fileName: "CNS-101_Rahul_Sharma_Signed.pdf",
      verifiedBy: "Sarah Johnson, RN"
    },
    {
      id: "CNS-102",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      consentType: "Cardiac Procedure & Telemetry Consent",
      relatedService: "Cardiac Stepdown Admission",
      requestedDate: "2026-11-28",
      consentStatus: "Pending Signature",
      documentStatus: "Pending Document",
      fileName: null,
      verifiedBy: null
    },
    {
      id: "CNS-103",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      consentType: "General Healthcare Treatment Consent",
      relatedService: "General Outpatient Encounter",
      requestedDate: "2026-11-19",
      consentStatus: "Verified Valid",
      documentStatus: "Pending",
      fileName: null,
      verifiedBy: "Sarah Johnson, RN"
    },
    {
      id: "CNS-104",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      consentType: "Surgical & Post-Op Care Consent",
      relatedService: "Post-Surgical Inpatient Recovery",
      requestedDate: "2026-11-20",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      fileName: "CNS-104_Neha_Mehta_Surgical.pdf",
      verifiedBy: "Dr. Anita Roy, MD"
    },
    {
      id: "CNS-105",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      consentType: "Emergency Treatment Authorization",
      relatedService: "Pulmonary Inpatient Admission",
      requestedDate: "2026-11-30",
      consentStatus: "Missing Consent",
      documentStatus: "Missing Form",
      fileName: null,
      verifiedBy: null
    },
    {
      id: "CNS-106",
      hospital: "City General Hospital",
      patientId: "PT-1006",
      patientName: "Arjun Mehta",
      consentType: "Orthopedic Procedure & Surgical Consent",
      relatedService: "Orthopedic Ward Admission",
      requestedDate: "2026-11-21",
      consentStatus: "Verified Valid",
      documentStatus: "Pending",
      fileName: null,
      verifiedBy: "Sarah Johnson, RN"
    },
    {
      id: "CNS-107",
      hospital: "City General Hospital",
      patientId: "PT-1007",
      patientName: "Sunita Rao",
      consentType: "Telehealth Consultation Consent",
      relatedService: "Virtual Cardiology Consultation",
      requestedDate: "2026-11-22",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      fileName: "CNS-107_Sunita_Rao_Telehealth.pdf",
      verifiedBy: "Dr. Sneha Shah, MD"
    },
    {
      id: "CNS-108",
      hospital: "City General Hospital",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      consentType: "Patient Data Sharing Consent",
      relatedService: "Regional Health Info Exchange",
      requestedDate: "2026-11-24",
      consentStatus: "Rejected",
      documentStatus: "Pending",
      fileName: null,
      verifiedBy: null
    },
    {
      id: "CNS-109",
      hospital: "City General Hospital",
      patientId: "PT-1010",
      patientName: "Kavita Reddy",
      consentType: "Remote Patient Monitoring (RPM) Consent",
      relatedService: "Home Cellular Telemetry Program",
      requestedDate: "2026-10-12",
      consentStatus: "Expired",
      documentStatus: "Pending Document",
      fileName: null,
      verifiedBy: null
    },
    {
      id: "CNS-201",
      hospital: "Medora Medical Center",
      patientId: "PT-1013",
      patientName: "Rohan Verma",
      consentType: "General Healthcare Treatment Consent",
      relatedService: "Stepdown ICU Admission",
      requestedDate: "2026-11-25",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      fileName: "CNS-201_Rohan_Verma_Signed.pdf",
      verifiedBy: "Sarah Johnson, RN"
    },
    {
      id: "CNS-202",
      hospital: "Medora Medical Center",
      patientId: "PT-1014",
      patientName: "Anjali Nair",
      consentType: "Emergency Treatment Authorization",
      relatedService: "Acute Telemetry Monitoring",
      requestedDate: "2026-11-29",
      consentStatus: "Pending Signature",
      documentStatus: "Pending Document",
      fileName: null,
      verifiedBy: null
    },
    {
      id: "CNS-203",
      hospital: "Medora Medical Center",
      patientId: "PT-1015",
      patientName: "Deepak Kulkarni",
      consentType: "Patient Data Sharing Consent",
      relatedService: "Regional Health Info Exchange",
      requestedDate: "2026-11-27",
      consentStatus: "Missing Consent",
      documentStatus: "Missing Form",
      fileName: null,
      verifiedBy: null
    }
  ],

  consentDirectives: [
    {
      id: "CD-901",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      status: "General Inpatient Consent Signed",
      isRestricted: false,
      custodian: "Self (Patient)",
      lastUpdated: "2026-11-18",
      categories: {
        demographics: { granted: true, visibleTo: ["All Clinical Roles", "Administration"], notes: "Full identity, contact, next of kin" },
        meds: { granted: true, visibleTo: ["Nursing", "Physicians", "Pharmacy"], notes: "Cardiometabolic medication regimen" },
        labs: { granted: true, visibleTo: ["Nursing", "Physicians", "Laboratory"], notes: "Routine blood glucose & metabolic panels" },
        notes: { granted: true, visibleTo: ["Primary Nursing", "Attending MD"], notes: "Inpatient clinical progress notes" },
        diagnoses: { granted: true, visibleTo: ["Care Team"], notes: "Hypertension & T2D diagnosis list" },
        treatmentPlans: { granted: true, visibleTo: ["Care Team", "Pharmacy"], notes: "Cardiometabolic care program targets" },
        billing: { granted: false, visibleTo: ["Hospital Finance Only"], notes: "Insurance ledger masked from clinical care staff" }
      },
      professionalScope: ["Inpatient Primary Nursing", "Attending Physicians", "Clinical Pharmacy", "Diagnostic Pathology & Laboratory", "Allied Health"],
      facilityScope: ["City General Hospital Main Campus"],
      emergencyOverridePolicy: "Standard Break-Glass Permitted with Audit Trail"
    },
    {
      id: "CD-902",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      status: "Restricted Consent Directive Active",
      isRestricted: true,
      custodian: "Legal Guardian (Arun Patel - Father)",
      lastUpdated: "2026-11-28",
      restrictedSummary: "External Telemetry, Sensitive Progress Notes, & Psychological History",
      categories: {
        demographics: { granted: true, visibleTo: ["Inpatient Nursing", "Admissions"], notes: "Basic identity and guardian contacts" },
        meds: { granted: true, visibleTo: ["Primary Nursing", "Attending Pulmonologist", "Pharmacy"], notes: "Inpatient respiratory inhalers & bronchodilators" },
        labs: { granted: false, visibleTo: ["Attending MD Only (Requires Task Clearance)"], notes: "Arterial blood gases and sensitive immunology panels restricted" },
        notes: { granted: false, visibleTo: ["Attending MD Only"], notes: "Psychiatric & adolescent behavioral progress notes restricted" },
        diagnoses: { granted: true, visibleTo: ["Inpatient Primary Nursing", "Attending MD"], notes: "Bronchial asthma problem list" },
        treatmentPlans: { granted: true, visibleTo: ["Primary Nursing", "Attending MD"], notes: "Asthma care plan & emergency action plan" },
        billing: { granted: false, visibleTo: ["Financial Services Only"], notes: "Private self-pay financial arrangement masked" }
      },
      professionalScope: ["Inpatient Primary Nursing (Limited)", "Attending Pulmonologist"],
      facilityScope: ["City General Hospital Pediatric/Adolescent Wing"],
      emergencyOverridePolicy: "Break-Glass Permitted with Mandatory Audit Logging & Post-Hoc Guardian Notification"
    },
    {
      id: "CD-903",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      status: "General Inpatient Consent Signed",
      isRestricted: false,
      custodian: "Self (Patient)",
      lastUpdated: "2026-11-19",
      categories: {
        demographics: { granted: true, visibleTo: ["All Clinical Roles"], notes: "Standard patient identity disclosures" },
        meds: { granted: true, visibleTo: ["Nursing", "Physicians", "Pharmacy"], notes: "COPD triple therapy medication records" },
        labs: { granted: true, visibleTo: ["Nursing", "Physicians", "Laboratory"], notes: "Sputum cultures & arterial blood gas panels" },
        notes: { granted: true, visibleTo: ["Primary Nursing", "Pulmonology Staff"], notes: "Respiratory nursing rounds & shift notes" },
        diagnoses: { granted: true, visibleTo: ["Care Team"], notes: "Severe chronic bronchitis problem list" },
        treatmentPlans: { granted: true, visibleTo: ["Care Team", "Respiratory Therapy"], notes: "BIPAP ventilation protocol" },
        billing: { granted: false, visibleTo: ["Billing Dept Only"], notes: "Claims processing ledger masked" }
      },
      professionalScope: ["Inpatient Primary Nursing", "Attending Pulmonologist", "Respiratory Therapists", "Pharmacy"],
      facilityScope: ["City General Hospital Main Campus"],
      emergencyOverridePolicy: "Standard Break-Glass Permitted with Audit Trail"
    },
    {
      id: "CD-904",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      status: "General Inpatient Consent Signed",
      isRestricted: false,
      custodian: "Self (Patient)",
      lastUpdated: "2026-11-20",
      categories: {
        demographics: { granted: true, visibleTo: ["All Clinical Roles"], notes: "Post-op admission identity disclosures" },
        meds: { granted: true, visibleTo: ["Nursing", "Physicians", "Pharmacy"], notes: "Post-cholecystectomy analgesia & antibiotics" },
        labs: { granted: true, visibleTo: ["Nursing", "Physicians", "Laboratory"], notes: "CBC and liver function monitoring" },
        notes: { granted: true, visibleTo: ["Surgical Nursing", "Attending Surgeon"], notes: "Post-operative surgical site assessments" },
        diagnoses: { granted: true, visibleTo: ["Care Team"], notes: "Acute cholecystitis surgical history" },
        treatmentPlans: { granted: true, visibleTo: ["Care Team"], notes: "Early ambulation & wound healing plan" },
        billing: { granted: false, visibleTo: ["Hospital Finance Only"], notes: "Surgical package insurance billing masked" }
      },
      professionalScope: ["Inpatient Primary Nursing", "General Surgery Team", "Clinical Pharmacy", "Diagnostic Lab"],
      facilityScope: ["City General Hospital Surgical Ward"],
      emergencyOverridePolicy: "Standard Break-Glass Permitted with Audit Trail"
    },
    {
      id: "CD-905",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      status: "Task-Scoped Access Active",
      isRestricted: true,
      custodian: "Medical Power of Attorney (Kavita Malhotra - Spouse)",
      lastUpdated: "2026-11-29",
      restrictedSummary: "Cardiology Second Opinion Notes & Non-Clinical Disclosures Restricted",
      categories: {
        demographics: { granted: true, visibleTo: ["All Roles"], notes: "Emergency admission demographics" },
        meds: { granted: true, visibleTo: ["Nursing", "Cardiology MD", "Pharmacy"], notes: "Anti-ischemic and beta-blocker therapy" },
        labs: { granted: true, visibleTo: ["Nursing", "Cardiology MD", "Pathology"], notes: "Cardiac enzymes (Troponin-I, CK-MB)" },
        notes: { granted: false, visibleTo: ["Attending Cardiologist Only"], notes: "Private family consultation notes restricted" },
        diagnoses: { granted: true, visibleTo: ["Care Team"], notes: "Unstable angina & CAD problem list" },
        treatmentPlans: { granted: true, visibleTo: ["Cardiac Care Team"], notes: "Cardiac rehabilitation & telemonitoring" },
        billing: { granted: false, visibleTo: ["Billing Dept Only"], notes: "Private insurance billing disclosures masked" }
      },
      professionalScope: ["Inpatient Primary Nursing", "Cardiology Care Team", "Clinical Pharmacy"],
      facilityScope: ["City General Hospital Cardiac Care Unit"],
      emergencyOverridePolicy: "STAT Break-Glass Permitted with Mandatory Incident Audit"
    }
  ],

  // Patient Consent Access Requests (NUR-P1-020)
  consentRequests: [
    {
      id: "CR-101",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      requesterName: "Sister Sunita Rao, RN",
      requesterRole: "Inpatient Primary Nursing (Ward 1)",
      requestedCategories: ["labs", "notes"],
      requestType: "Task-based Consent",
      taskName: "STAT Arterial Blood Gas (ABG) panel and nocturnal telemetry review",
      justification: "Patient experienced sudden SpO2 desaturation to 90% at 04:30 AM. Need immediate visibility into past ABG baselines and pulmonology progress notes to titrate oxygen flow.",
      status: "Approved",
      submittedAt: "2026-11-30 08:30 AM",
      reviewedBy: "Dr. Sneha Shah (Attending Pulmonologist)",
      reviewedAt: "2026-11-30 08:45 AM",
      reviewNotes: "Approved for acute episode management. Access active for current shift (valid 8 hours).",
      expiresAt: "2026-11-30 04:45 PM"
    },
    {
      id: "CR-102",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      requesterName: "Sister Sunita Rao, RN",
      requesterRole: "Inpatient Primary Nursing (Ward 2)",
      requestedCategories: ["notes"],
      requestType: "Shift Duration Access (8 Hours)",
      taskName: "Routine shift handover & telemetry arrhythmia documentation",
      justification: "Need access to previous shift cardiology consult notes to assess post-ambulation arrhythmia response.",
      status: "Pending Approval",
      submittedAt: "2026-11-30 09:15 AM",
      reviewedBy: "Institutional Privacy Officer / Dr. Rajesh Mehta",
      reviewedAt: null,
      reviewNotes: null,
      expiresAt: null
    },
    {
      id: "CR-103",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      requesterName: "External Research Coordinator",
      requesterRole: "Clinical Research Team",
      requestedCategories: ["demographics", "billing", "notes"],
      requestType: "Institutional Data Access",
      taskName: "Adolescent Asthma Clinical Trial Enrollment Screening",
      justification: "Screening patient electronic records for multi-center clinical registry inclusion.",
      status: "Rejected",
      submittedAt: "2026-11-29 02:00 PM",
      reviewedBy: "Legal Guardian (Arun Patel - Father)",
      reviewedAt: "2026-11-29 04:30 PM",
      reviewNotes: "Rejected by patient guardian. Patient declines non-essential research registry disclosures.",
      expiresAt: null
    }
  ],

  // Institutional Consent Audit Log & History (NUR-P1-020)
  consentHistory: [
    {
      id: "CH-501",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 08:45 AM",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      eventType: "Task-based Consent Approved",
      actor: "Dr. Sneha Shah (Attending MD)",
      categoryAffected: "labs, notes",
      details: "Task-based clearance approved for Sister Sunita Rao, RN. Task: STAT ABG blood gas analysis & nocturnal telemetry review. Valid 8 hours.",
      accessMode: "Audited Task Clearance"
    },
    {
      id: "CH-502",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 03:15 AM",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      eventType: "Emergency Access Request (Break-Glass)",
      actor: "Sister Sunita Rao, RN",
      categoryAffected: "notes, external telemetry",
      details: "Emergency clinical break-glass override executed for acute SpO2 desaturation event (90% on room air). Attending MD and guardian alerted post-event.",
      accessMode: "Emergency Break-Glass Override"
    },
    {
      id: "CH-503",
      hospital: "City General Hospital",
      timestamp: "2026-11-29 04:30 PM",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      eventType: "Access Request Rejected",
      actor: "Arun Patel (Legal Guardian)",
      categoryAffected: "demographics, billing, notes",
      details: "Patient guardian rejected research registry screening access request submitted by Clinical Research Team.",
      accessMode: "Directive Enforcement"
    },
    {
      id: "CH-504",
      hospital: "City General Hospital",
      timestamp: "2026-11-28 11:00 AM",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      eventType: "Consent Directive Created",
      actor: "Admissions Privacy Officer & Arun Patel",
      categoryAffected: "All 7 Categories",
      details: "Patient and guardian executed restricted consent directive CD-902, restricting external telemetry and psychiatric progress notes.",
      accessMode: "Consent Directive Registration"
    },
    {
      id: "CH-505",
      hospital: "City General Hospital",
      timestamp: "2026-11-18 09:00 AM",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      eventType: "General Inpatient Consent Executed",
      actor: "Rahul Sharma (Patient)",
      categoryAffected: "demographics, meds, labs, notes, diagnoses, treatmentPlans",
      details: "Patient signed institutional General Inpatient Consent for full inpatient care and multidisciplinary care team disclosures.",
      accessMode: "Standard Admission Consent"
    }
  ],

  // Activity Log
  // Independent Nursing Clinical Assessments (NUR-P1-008)
  assessments: [
    {
      id: "ASM-101",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      assessmentType: "Initial Assessment",
      chiefComplaint: "Occipital throbbing headache and blurred vision for 2 days",
      gcsScore: "15/15",
      morseFallRisk: "Low Risk (15 pts)",
      bradenSkinRisk: "No Risk (18 pts)",
      breathSounds: "Clear bilaterally, vesicular.",
      circulation: "Radial pulse 2+ regular, capillary refill < 2s.",
      abdominal: "Soft, non-distended, normoactive bowel sounds.",
      nursingNotes: "Patient seated upright in bed, cooperative. Expressed anxiety over hypertensive spike. Reassurance and dark quiet environment provided.",
      progressNotes: "S: Occipital throbbing headache. B: Essential hypertension non-compliance. A: Hypertensive crisis risk. R: Administer scheduled Amlodipine, dark quiet room, re-check BP in 2 hours.",
      observationNotes: "Ambulating with steady gait. Tolerating oral fluids well.",
      recordedBy: "Sarah Johnson, RN",
      timestamp: "2026-11-20 08:30 AM"
    },
    {
      id: "ASM-102",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      assessmentType: "Follow-up Assessment",
      chiefComplaint: "Post-MI follow-up and intermittent palpitations",
      gcsScore: "15/15",
      morseFallRisk: "Low Risk (0 pts)",
      bradenSkinRisk: "No Risk (18 pts)",
      breathSounds: "Bilateral vesicular, no adventitious sounds.",
      circulation: "Radial pulse 104 bpm, sinus rhythm on telemetry.",
      abdominal: "Normal active bowel sounds, non-tender.",
      nursingNotes: "Continuous cardiac telemetry active. Encouraged deep breathing relaxation techniques.",
      progressNotes: "S: Palpitations upon exertion. B: Post-MI stenting 2 months ago. A: Sinus tachycardia. R: Continuous telemetry monitoring, notify Dr. Sneha Shah.",
      observationNotes: "Resting in semi-Fowler position. No acute distress observed.",
      recordedBy: "Sarah Johnson, RN",
      timestamp: "2026-11-20 09:15 AM"
    }
  ],

  activities: [
    { id: "ACT-801", hospital: "City General Hospital", title: "Vital Signs Recorded", desc: "BP 168/102 mmHg and pulse 88 recorded for Rahul Sharma (PT-1001)", time: "08:15 AM", type: "vitals", user: "Sarah Johnson, RN" },
    { id: "ACT-802", hospital: "City General Hospital", title: "Patient Marked Ready", desc: "Amit Shah (PT-1003) verified and marked ready for Dr. Anita Patel consultation", time: "08:45 AM", type: "queue", user: "Sarah Johnson, RN" },
    { id: "ACT-803", hospital: "City General Hospital", title: "Shift Handover Accepted", desc: "Sarah Johnson accepted morning Day Shift responsibilities from Night Staff", time: "07:05 AM", type: "shift", user: "Sarah Johnson, RN" },
    { id: "ACT-804", hospital: "City General Hospital", title: "Task Completed", desc: "Gait training completed for Mehul Patel (Bed 305-B)", time: "09:10 AM", type: "task", user: "Sarah Johnson, RN" }
  ],

  // Clinical Documents
    // Clinical Documents & Encounter Attachments (NUR-P1-021)
  documents: [
    {
      id: "DOCU-101",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      encounterId: "ENC-2026-118",
      encounterType: "Inpatient Acute Admission",
      encounterDate: "2026-11-18",
      title: "Admission Nursing Comprehensive Assessment & Fall Risk Score",
      category: "Nursing Assessment",
      type: "PDF Document",
      size: "1.8 MB",
      date: "2026-11-18",
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Sister Sunita Rao, RN (Verified & Digitally Signed)",
      verified: true,
      summary: "Comprehensive baseline nursing intake. Morse Fall Scale score 45 (Moderate Risk). High-blood pressure monitoring protocol initiated. NKDA verified.",
      downloadableContent: "Admission Nursing Comprehensive Assessment - Patient: Rahul Sharma (PT-1001) - Morse Fall Score: 45 - Protocol: Q4H BP Monitoring"
    },
    {
      id: "DOCU-102",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Ward 1 (Female) / 202-B",
      encounterId: "ENC-2026-119",
      encounterType: "Surgical Post-Op Care",
      encounterDate: "2026-11-19",
      title: "Post-Operative Day 2 Surgical Incision Site Wound Photo",
      category: "Wound Image",
      type: "Image (JPEG)",
      size: "2.8 MB",
      date: "2026-11-19",
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Dr. Vikram Joshi, MD & Sister Sunita Rao, RN",
      verified: true,
      summary: "Right lower-extremity surgical incision evaluated. Clean margins, surgical staples intact, no dehiscence or purulence. Dry dressing reapplied.",
      woundDetails: {
        anatomicalLocation: "Right Tibia Surgical Incision (Mid-Shaft)",
        woundStage: "Surgical Incision (Primary Intention)",
        dimensions: "8.5 cm x 0.4 cm x 0.1 cm",
        exudate: "Scant Serosanguinous",
        woundBed: "Healthy Red Granulation (100%)",
        edges: "Well-approximated with 14 surgical staples intact",
        periwound: "Mild erythema within 2mm of staples, no heat or induration",
        painScore: "2 / 10 (Controlled with oral analgesia)",
        photographyConsentVerified: true
      },
      downloadableContent: "Wound Clinical Evaluation Report - Patient: Neha Mehta (PT-1004) - Incision: 8.5cm Right Tibia - Staples: 14 Intact - Exudate: Scant"
    },
    {
      id: "DOCU-103",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      ward: "Ward 2 (Male) / 206-B",
      encounterId: "ENC-2026-121",
      encounterType: "Inpatient Cardiac & Mobility Care",
      encounterDate: "2026-11-20",
      title: "Sacral Pressure Injury Stage 2 Progress Photo & Measurement Grid",
      category: "Wound Image",
      type: "Image (JPEG)",
      size: "3.2 MB",
      date: "2026-11-20",
      uploadedBy: "Sister Preeti Desai, RN",
      verifiedBy: "Sister Sunita Rao, RN",
      verified: true,
      summary: "Sacral non-blanching partial-thickness tissue loss monitored. Hydrocolloid dressing regimen maintained. Q2H repositioning log active.",
      woundDetails: {
        anatomicalLocation: "Sacral Region (Coccygeal Prominence)",
        woundStage: "Pressure Injury Stage 2 (Partial Thickness Skin Loss)",
        dimensions: "3.2 cm x 2.4 cm x 0.3 cm",
        exudate: "Moderate Serous (Odorless)",
        woundBed: "85% Granulation Pink Tissue, 15% Superficial Moist Slough",
        edges: "Distinct, non-undermined, clean margins",
        periwound: "Intact, non-macerated, barrier cream applied",
        painScore: "3 / 10 on palpation",
        photographyConsentVerified: true
      },
      downloadableContent: "Sacral Pressure Injury Staging Report - Patient: Vikram Malhotra (PT-1005) - Stage 2 (3.2cm x 2.4cm) - Hydrocolloid Regimen Active"
    },
    {
      id: "DOCU-104",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 (Pulmonary) / 301-A",
      encounterId: "ENC-2026-120",
      encounterType: "Acute Pulmonary Exacerbation",
      encounterDate: "2026-11-19",
      title: "Arterial Blood Gas (ABG) & Pulmonary Function Diagnostic Report",
      category: "Diagnostic Report",
      type: "PDF Document",
      size: "1.2 MB",
      date: "2026-11-19",
      uploadedBy: "Clinical Pathology Department",
      verifiedBy: "Dr. Sneha Shah, MD (Pulmonology)",
      verified: true,
      summary: "pH 7.32, PaCO2 52 mmHg, PaO2 64 mmHg, HCO3 28 mEq/L, SaO2 91% on room air. Partially compensated respiratory acidosis. BIPAP adjusted.",
      downloadableContent: "Diagnostic ABG Panel Report - Patient: Amit Shah (PT-1003) - pH: 7.32 - PaCO2: 52 - PaO2: 64 - Acidosis Compensated"
    },
    {
      id: "DOCU-105",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      encounterId: "ENC-2026-118",
      encounterType: "Inpatient Acute Admission",
      encounterDate: "2026-11-18",
      title: "12-Lead Electrocardiogram Baseline Rhythm Strip & Analysis",
      category: "Radiology / Imaging",
      type: "PDF Document",
      size: "950 KB",
      date: "2026-11-18",
      uploadedBy: "Cardiology Diagnostic Suite",
      verifiedBy: "Dr. Rajesh Mehta, MD",
      verified: true,
      summary: "Normal sinus rhythm at 78 bpm. PR interval 160ms, QRS 88ms, QTc 418ms. Left ventricular hypertrophy voltage criteria noted.",
      downloadableContent: "12-Lead ECG Analysis Report - Patient: Rahul Sharma (PT-1001) - Rate: 78 bpm - Normal Sinus Rhythm - LVH Noted"
    },
    {
      id: "DOCU-106",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      ward: "Ward 1 (Female) / 108-B",
      encounterId: "ENC-2026-117",
      encounterType: "Adolescent Respiratory Observation",
      encounterDate: "2026-11-19",
      title: "Continuous Nocturnal Pulse Oximetry Telemetry Log Strip",
      category: "Diagnostic Report",
      type: "PDF Document",
      size: "1.5 MB",
      date: "2026-11-19",
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Sister Sunita Rao, RN",
      verified: true,
      summary: "Continuous 8-hour BLE pulse oximetry recording. Average SpO2 94.2%, nadir 90% recorded at 04:15 AM. Oxygen cannula titrated to 2 L/min.",
      downloadableContent: "Continuous Pulse Oximetry Telemetry Log - Patient: Priya Patel (PT-1002) - Average SpO2: 94.2% - Nadir: 90% - O2 Titration Logged"
    },
    {
      id: "DOCU-107",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Ward 1 (Female) / 202-B",
      encounterId: "ENC-2026-119",
      encounterType: "Surgical Post-Op Care",
      encounterDate: "2026-11-18",
      title: "Surgical Safety Checklist & Pre-Operative Clearance Dossier",
      category: "Consent Form",
      type: "PDF Document",
      size: "2.1 MB",
      date: "2026-11-18",
      uploadedBy: "Surgical Admissions Office",
      verifiedBy: "Dr. Vikram Joshi, MD",
      verified: true,
      summary: "Sign-in, Time-out, and Sign-out WHO surgical safety checklist completed. Patient consent and anesthesia clearance validated.",
      downloadableContent: "WHO Surgical Safety Checklist - Patient: Neha Mehta (PT-1004) - Pre-Op Clearance: Complete - Anesthesia Class: ASA II"
    },
    {
      id: "DOCU-108",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 (Pulmonary) / 301-A",
      encounterId: "ENC-2026-120",
      encounterType: "Acute Pulmonary Exacerbation",
      encounterDate: "2026-11-19",
      title: "Inpatient General Consent Directive & Care Directives Form",
      category: "Consent Form",
      type: "PDF Document",
      size: "820 KB",
      date: "2026-11-19",
      uploadedBy: "Admissions Privacy Office",
      verifiedBy: "Sister Sunita Rao, RN",
      verified: true,
      summary: "Institutional Inpatient Care Consent signed by patient. Medical Power of Attorney acknowledged. Standard clinical disclosures authorized.",
      downloadableContent: "Inpatient General Consent Directive - Patient: Amit Shah (PT-1003) - General Consent Signed - Full Care Team Access Authorized"
    },
    {
      id: "DOCU-109",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      encounterId: "ENC-2026-118",
      encounterType: "Inpatient Acute Admission",
      encounterDate: "2026-11-20",
      title: "Multidisciplinary Discharge Instructions & Home Medication Reconciliation",
      category: "Discharge Summary",
      type: "PDF Document",
      size: "2.6 MB",
      date: "2026-11-20",
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Dr. Rajesh Mehta, MD",
      verified: true,
      summary: "Discharge clearance dossier. Take-home Amlodipine 5mg OD, Metformin 500mg BD. Cardiology outpatient follow-up booked for Nov 25.",
      downloadableContent: "Hospital Discharge Summary & Rx Reconciliation - Patient: Rahul Sharma (PT-1001) - Clearances: Physician, Nursing, Pharmacy Approved"
    },
    {
      id: "DOCU-110",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Ward 1 (Female) / 202-B",
      encounterId: "ENC-2026-119",
      encounterType: "Surgical Post-Op Care",
      encounterDate: "2026-11-20",
      title: "Abdominal Laparoscopic Trocar Site Healing Photo (Post-Op Day 3)",
      category: "Wound Image",
      type: "Image (JPEG)",
      size: "2.5 MB",
      date: "2026-11-20",
      uploadedBy: "Sister Sunita Rao, RN",
      verifiedBy: "Sister Sunita Rao, RN",
      verified: true,
      summary: "Three laparoscopic port sites inspected. Incision lines dry, subcuticular sutures intact, no erythema or signs of infection.",
      woundDetails: {
        anatomicalLocation: "Abdominal Umbilical & Left Lower Quadrant Ports",
        woundStage: "Laparoscopic Port Closure (Primary Healing)",
        dimensions: "1.2 cm x 0.2 cm each (3 sites)",
        exudate: "None (Dry & Sealed)",
        woundBed: "Healthy Red Epithelializing (100%)",
        edges: "Fully closed with Dermabond tissue adhesive",
        periwound: "Normal skin color, soft, no tenderness",
        painScore: "1 / 10",
        photographyConsentVerified: true
      },
      downloadableContent: "Laparoscopic Port Wound Healing Report - Patient: Neha Mehta (PT-1004) - 3 Sites Sealed - Dermabond Intact - No Complications"
    }
  ],

  // Team Duty Roster & Workstation Allocation (NUR-P1-022)
  dutyRoster: [
    {
      id: "ROST-101",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      date: "2026-11-20",
      day: "Thursday (Today)",
      shiftType: "Morning / Day Shift (07:00 – 15:30)",
      nurseName: "Sister Sunita Rao, RN",
      nurseRole: "Primary Bedside Nurse",
      station: "Station WARD2-PC04",
      assignedBeds: "204-A, 206-B, 208-A",
      censusCount: 3,
      status: "Active On Duty"
    },
    {
      id: "ROST-102",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      date: "2026-11-20",
      day: "Thursday (Today)",
      shiftType: "Morning / Day Shift (07:00 – 15:30)",
      nurseName: "Sister Deepa Nair, RN",
      nurseRole: "Triage & Acute Assessment RN",
      station: "Intake Station 02",
      assignedBeds: "201-A, 202-A, 203-B",
      censusCount: 3,
      status: "Active On Duty"
    },
    {
      id: "ROST-103",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      date: "2026-11-20",
      day: "Thursday (Today)",
      shiftType: "Evening Shift (15:00 – 23:30)",
      nurseName: "Sister Preeti Desai, RN",
      nurseRole: "Evening Charge Nurse",
      station: "Charge Desk Station 01",
      assignedBeds: "Ward 2 All Beds (12)",
      censusCount: 12,
      status: "Scheduled"
    },
    {
      id: "ROST-104",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      date: "2026-11-20",
      day: "Thursday (Today)",
      shiftType: "Evening Shift (15:00 – 23:30)",
      nurseName: "Pooja Verma, RN",
      nurseRole: "Staff Bedside Nurse",
      station: "Station WARD2-PC02",
      assignedBeds: "204-A, 205-B, 206-B",
      censusCount: 3,
      status: "Scheduled"
    },
    {
      id: "ROST-105",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      date: "2026-11-20",
      day: "Thursday (Today)",
      shiftType: "Night Shift (23:00 – 07:30)",
      nurseName: "David Miller, RN",
      nurseRole: "Night Charge Nurse & Telemetry Lead",
      station: "Telemetry Central Console",
      assignedBeds: "Ward 2 All Beds (12)",
      censusCount: 12,
      status: "Scheduled"
    },
    {
      id: "ROST-106",
      hospital: "City General Hospital",
      ward: "Ward 1 (Female) & Post-Op",
      date: "2026-11-20",
      day: "Thursday (Today)",
      shiftType: "Morning / Day Shift (07:00 – 15:30)",
      nurseName: "Kavita Sen, RN",
      nurseRole: "Post-Operative Recovery Lead",
      station: "Ward 1 Station 01",
      assignedBeds: "101-B, 102-B, 104-A",
      censusCount: 3,
      status: "Active On Duty"
    }
  ],

  // Nurse Personal Shift Schedule (NUR-P1-022)
  shiftSchedule: [
    {
      id: "SCH-201",
      hospital: "City General Hospital",
      day: "Monday",
      date: "Nov 17, 2026",
      shiftName: "Day Shift",
      shiftTimings: "07:00 – 15:30",
      facility: "City General Hospital Main Campus",
      ward: "Ward 2 (Male) & General Medicine",
      breaks: "Tea: 10:00 – 10:15 | Meal: 12:30 – 13:15",
      workstation: "Station WARD2-PC04",
      assignedPatients: ["Rahul Sharma (204-A)", "Amit Shah (301-A)"],
      status: "Completed"
    },
    {
      id: "SCH-202",
      hospital: "City General Hospital",
      day: "Tuesday",
      date: "Nov 18, 2026",
      shiftName: "Day Shift",
      shiftTimings: "07:00 – 15:30",
      facility: "City General Hospital Main Campus",
      ward: "Ward 2 (Male) & General Medicine",
      breaks: "Tea: 10:00 – 10:15 | Meal: 12:30 – 13:15",
      workstation: "Station WARD2-PC04",
      assignedPatients: ["Rahul Sharma (204-A)", "Vikram Malhotra (206-B)"],
      status: "Completed"
    },
    {
      id: "SCH-203",
      hospital: "City General Hospital",
      day: "Wednesday",
      date: "Nov 19, 2026",
      shiftName: "Day Shift",
      shiftTimings: "07:00 – 15:30",
      facility: "City General Hospital Main Campus",
      ward: "Ward 2 (Male) & General Medicine",
      breaks: "Tea: 10:00 – 10:15 | Meal: 12:30 – 13:15",
      workstation: "Station WARD2-PC04",
      assignedPatients: ["Rahul Sharma (204-A)", "Vikram Malhotra (206-B)", "Priya Patel (108-B)"],
      status: "Completed"
    },
    {
      id: "SCH-204",
      hospital: "City General Hospital",
      day: "Thursday (Today)",
      date: "Nov 20, 2026",
      shiftName: "Day Shift",
      shiftTimings: "07:00 – 15:30",
      facility: "City General Hospital Main Campus",
      ward: "Ward 2 (Male) & General Medicine",
      breaks: "Tea: 10:00 – 10:15 | Meal: 12:30 – 13:15",
      workstation: "Station WARD2-PC04",
      assignedPatients: ["Rahul Sharma (204-A)", "Vikram Malhotra (206-B)", "Amit Shah (301-A)"],
      status: "Active On Duty"
    },
    {
      id: "SCH-205",
      hospital: "City General Hospital",
      day: "Friday",
      date: "Nov 21, 2026",
      shiftName: "Day Shift",
      shiftTimings: "07:00 – 15:30",
      facility: "City General Hospital Main Campus",
      ward: "Ward 2 (Male) & General Medicine",
      breaks: "Tea: 10:00 – 10:15 | Meal: 12:30 – 13:15",
      workstation: "Station WARD2-PC04",
      assignedPatients: ["Ward 2 Census Allocation"],
      status: "Scheduled"
    },
    {
      id: "SCH-206",
      hospital: "City General Hospital",
      day: "Saturday",
      date: "Nov 22, 2026",
      shiftName: "Off Duty / Roster Rest Day",
      shiftTimings: "Off Duty",
      facility: "City General Hospital",
      ward: "None",
      breaks: "None",
      workstation: "None",
      assignedPatients: [],
      status: "Off Duty"
    }
  ],

  // Structured SBAR Shift Handover Records (NUR-P1-022)
  shiftHandovers: [
    {
      id: "HO-301",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      handoverDate: "2026-11-20",
      handoverTime: "15:15 PM",
      outgoingNurse: "Sister Sunita Rao, RN",
      incomingNurse: "Sister Preeti Desai, RN (Evening Charge Nurse)",
      shiftFrom: "Day Shift (07:00 – 15:30)",
      shiftTo: "Evening Shift (15:00 – 23:30)",
      sbar: {
        situation: "12 Inpatients in Ward 2. 1 new admission arriving (Neha Mehta, Bed 202-B). 1 discharge completed (Rahul Sharma, Bed 204-A).",
        background: "Patient Vikram Malhotra (Bed 206-B) had episode of sinus tachycardia post-ambulation; cardiac enzymes sent. Priya Patel (Bed 108-B) nocturnal desaturation resolved, O2 on 2L/min.",
        assessment: "Unit acuity score 2.8 (Moderate-High). 2 patients on continuous telemetry. IV fluids running on Beds 202-B and 206-B. Controlled drug count verified: 100% agreement.",
        recommendation: "1. Check repeat Troponin-I for Vikram Malhotra at 16:30 PM. 2. Administer IV Ceftriaxone to Neha Mehta at 16:00 PM. 3. Monitor Priya Patel SpO2 Q2H."
      },
      narcoticsReconciliation: "All scheduled controlled substances accounted for. Emergency crash cart verified and lock sealed #CC-8821.",
      status: "Handover Signed & Acknowledged"
    },
    {
      id: "HO-302",
      hospital: "City General Hospital",
      ward: "Ward 2 (Male) & General Medicine",
      handoverDate: "2026-11-20",
      handoverTime: "07:00 AM",
      outgoingNurse: "David Miller, RN (Night Charge Nurse)",
      incomingNurse: "Sister Sunita Rao, RN",
      shiftFrom: "Night Shift (23:00 – 07:30)",
      shiftTo: "Day Shift (07:00 – 15:30)",
      sbar: {
        situation: "Overnight unit census 11 patients. No emergency codes activated. All night vital observations charted.",
        background: "Rahul Sharma experienced morning BP spike 168/102; Dr. Rajesh Mehta notified, Amlodipine 5mg dose scheduled for 10:30 AM.",
        assessment: "Patients resting comfortably. Zero telemetry alarms triggered post 05:00 AM.",
        recommendation: "Check fasting blood sugars prior to morning breakfast trays; initiate morning medication rounds."
      },
      narcoticsReconciliation: "Night-to-Morning narcotic register co-signed. Count: Complete.",
      status: "Handover Signed & Acknowledged"
    }
  ],

  // Patient Education & Clinical Counseling Records (NUR-P1-023)
  patientEducation: [
    {
      id: "EDU-101",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      domain: "Diet Instructions",
      topic: "Low Sodium (< 2g/day) & Diabetic Carbohydrate Consistency",
      deliveryMethod: "Bedside Verbal Counseling & Written Handout",
      recipient: "Patient Self & Spouse (Sunita Sharma)",
      comprehensionRating: "Excellent (Full return understanding demonstrated)",
      teachBackScore: "95%",
      barriers: "None Identified",
      materialsProvided: ["DASH Diet Pocket Guide", "Diabetic Grocery Exchange List", "Hidden Sodium Food Chart"],
      date: "2026-11-20",
      time: "10:45 AM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Educated patient on reading nutrition labels for sodium per serving. Emphasized avoiding canned broths, pickles, and processed meats. Discussed spreading carbohydrate portions evenly across three meals to prevent postprandial glucose excursions.",
      followUpNeeded: "Reinforce at discharge medication reconciliation",
      downloadableContent: "Patient Dietary Education Guide - Low Sodium DASH Diet & Diabetes Meal Planning - Patient: Rahul Sharma (PT-1001)"
    },
    {
      id: "EDU-102",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      domain: "Medication Counseling",
      topic: "Amlodipine 5mg & Metformin 500mg Regimen Adherence",
      deliveryMethod: "Hands-On Teach-Back Return Demonstration",
      recipient: "Patient Self",
      comprehensionRating: "Good (Understood timing, minor clarification given)",
      teachBackScore: "90%",
      barriers: "None Identified",
      materialsProvided: ["Personal Medication Schedule Chart", "7-Day Weekly Pill Organizer"],
      date: "2026-11-20",
      time: "11:15 AM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Explained Amlodipine mechanism for blood pressure control; warned regarding peripheral ankle edema. Reviewed Metformin gastrointestinal side effects and instructed taking immediately with evening meal. Demonstrated setup in 7-day pillbox.",
      followUpNeeded: "Verify morning blood pressure diary compliance",
      downloadableContent: "Medication Counseling & Adherence Guide - Amlodipine & Metformin - Patient: Rahul Sharma (PT-1001)"
    },
    {
      id: "EDU-103",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Ward 1 (Female) / 202-B",
      domain: "Home Care Instructions",
      topic: "Surgical Incision Hygiene & Dressing Protocol",
      deliveryMethod: "Hands-On Teach-Back Return Demonstration",
      recipient: "Patient Self & Daughter (Pooja Mehta)",
      comprehensionRating: "Excellent (Independent dressing return demonstration)",
      teachBackScore: "98%",
      barriers: "None Identified",
      materialsProvided: ["Post-Operative Wound Care Booklet", "Sterile Gauze & Hypoallergenic Tape Sample Kit"],
      date: "2026-11-19",
      time: "14:30 PM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Taught clean technique for incision dressing changes. Instructed keeping wound dry for first 48 hours; sponge baths only until surgeon inspects staples at post-op day 10. Demonstrated recognizing wound healing progression vs infection.",
      followUpNeeded: "Wound inspection scheduled for tomorrow morning rounds",
      downloadableContent: "Post-Operative Surgical Wound Care Instructions - Patient: Neha Mehta (PT-1004)"
    },
    {
      id: "EDU-104",
      hospital: "City General Hospital",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      ward: "Ward 1 (Female) / 108-B",
      domain: "Medication Counseling",
      topic: "Metered-Dose Inhaler (MDI) with Spacer Technique",
      deliveryMethod: "Hands-On Teach-Back Return Demonstration",
      recipient: "Patient & Father (Arun Patel)",
      comprehensionRating: "Excellent (Return demonstration of slow inhalation & breath-hold)",
      teachBackScore: "96%",
      barriers: "Mild Anxiety Regarding Inhaler Dependency",
      materialsProvided: ["Asthma Inhaler Technique Guide", "AeroChamber Spacer Device"],
      date: "2026-11-19",
      time: "16:00 PM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Detailed instruction on using spacer with Budesonide/Formoterol inhaler: 1 puff, slow deep inhalation over 5 seconds, followed by 10-second breath hold. Instructed oral rinsing post-inhalation to prevent oral thrush.",
      followUpNeeded: "Recheck inhaler technique prior to discharge",
      downloadableContent: "Metered-Dose Inhaler with Spacer Education - Patient: Priya Patel (PT-1002)"
    },
    {
      id: "EDU-105",
      hospital: "City General Hospital",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      ward: "Ward 3 (Pulmonary) / 301-A",
      domain: "Home Care Instructions",
      topic: "Pursed-Lip Breathing & Home Oxygen Safety Protocol",
      deliveryMethod: "Bedside Verbal Counseling & Practical Demonstration",
      recipient: "Patient Self & Caregiver",
      comprehensionRating: "Good (Demonstrated pursed-lip exhalation technique)",
      teachBackScore: "88%",
      barriers: "Mild Dyspnea / Shortness of Breath During Talking",
      materialsProvided: ["COPD Breathing Techniques Pamphlet", "Home Oxygen Fire Safety Warning Sheet"],
      date: "2026-11-19",
      time: "11:00 AM",
      counseledBy: "Respiratory Therapist & Sister Sunita Rao, RN",
      notes: "Demonstrated 2-count nasal inhalation with 4-count pursed-lip exhalation to prevent air trapping. Reviewed home oxygen concentrator safety: no smoking, keep 10ft from open flames, tubing trip hazard mitigation.",
      followUpNeeded: "Reinforce at afternoon pulmonary rounds",
      downloadableContent: "COPD Home Breathing & Oxygen Safety Protocol - Patient: Amit Shah (PT-1003)"
    },
    {
      id: "EDU-106",
      hospital: "City General Hospital",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      ward: "Ward 1 (Female) / 202-B",
      domain: "Follow-up Advice",
      topic: "Post-Operative Red-Flag Warning Signs & Emergency Escalation",
      deliveryMethod: "Written Handout & Verbal Review",
      recipient: "Patient & Family",
      comprehensionRating: "Excellent (Verbalized 5 red-flag symptoms)",
      teachBackScore: "100%",
      barriers: "None Identified",
      materialsProvided: ["Discharge Red-Flag Warning Magnet", "24/7 Nurse Triage Contact Card"],
      date: "2026-11-20",
      time: "09:30 AM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Educated on red-flag symptoms requiring urgent ER evaluation: fever > 101.5°F, foul-smelling or purulent incision drainage, sudden calf pain/swelling (DVT alert), or intractable nausea. Provided direct telephone numbers for triage line.",
      followUpNeeded: "Included in formal discharge clearance packet",
      downloadableContent: "Post-Surgical Red-Flag Warnings & Emergency Contact Guide - Patient: Neha Mehta (PT-1004)"
    },
    {
      id: "EDU-107",
      hospital: "City General Hospital",
      patientId: "PT-1005",
      patientName: "Vikram Malhotra",
      ward: "Ward 2 (Male) / 206-B",
      domain: "Home Care Instructions",
      topic: "Cardiac Sternal Precautions & Activity Pacing",
      deliveryMethod: "Bedside Verbal Counseling & Mobility Simulation",
      recipient: "Patient Self & Spouse (Kavita Malhotra)",
      comprehensionRating: "Good (Understood weight limits and log-roll transfer)",
      teachBackScore: "92%",
      barriers: "None Identified",
      materialsProvided: ["Cardiac Recovery Activity Guidelines Booklet"],
      date: "2026-11-20",
      time: "10:15 AM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Taught log-rolling technique when rising from bed to minimize thoracic strain. Instructed no pushing/pulling > 10 lbs for 4 weeks. Emphasized interval walking with planned rest periods; avoid straining during bowel movements.",
      followUpNeeded: "Coordinate with Outpatient Cardiac Rehabilitation",
      downloadableContent: "Cardiac Recovery & Activity Pacing Instructions - Patient: Vikram Malhotra (PT-1005)"
    },
    {
      id: "EDU-108",
      hospital: "City General Hospital",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      ward: "Ward 2 (Male) / 204-A",
      domain: "Follow-up Advice",
      topic: "Hypertension Red-Flag Warning Signs & Clinic Follow-Up Schedule",
      deliveryMethod: "Written Handout & Verbal Counseling",
      recipient: "Patient & Spouse",
      comprehensionRating: "Excellent (Confirmed appointment date and red-flag symptoms)",
      teachBackScore: "96%",
      barriers: "None Identified",
      materialsProvided: ["Cardiometabolic Follow-up Appointment Slip", "Home BP Diary Card"],
      date: "2026-11-20",
      time: "11:45 AM",
      counseledBy: "Sister Sunita Rao, RN",
      notes: "Reviewed warning signs of hypertensive urgency/emergency: severe occipital headache, blurred vision, chest tightness, or systolic BP >= 180. Confirmed outpatient cardiology follow-up appointment with Dr. Rajesh Mehta on Nov 25 at 11:30 AM.",
      followUpNeeded: "Bring completed 7-day BP log to follow-up visit",
      downloadableContent: "Hypertension Red Flags & Outpatient Clinic Follow-Up Plan - Patient: Rahul Sharma (PT-1001)"
    }
  ],

  // Longitudinal Care Programs (NUR-P1-027)
  // Programs, target outcomes, enrolled patients, program tasks, timeline milestones, and clinical notes
  carePrograms: [
    {
      id: "PROG-101",
      hospital: "City General Hospital",
      name: "Cardiometabolic Comprehensive Care Program",
      category: "Chronic Disease Management",
      leadPhysician: "Dr. Rajesh Mehta, MD",
      primaryNurse: "Sarah Johnson, RN",
      duration: "16 Weeks",
      status: "Active",
      description: "Integrated glycemic control, continuous home BP tele-titration, renal microalbuminuria screening, and personalized cardiovascular nutrition.",
      targetOutcomes: [
        { metric: "Systolic BP < 130 mmHg", targetRate: 85, currentRate: 78, unit: "% of cohort" },
        { metric: "HbA1c < 7.0%", targetRate: 80, currentRate: 74, unit: "% of cohort" },
        { metric: "Medication Adherence > 90%", targetRate: 90, currentRate: 92, unit: "% adherence" }
      ],
      patients: [
        {
          patientId: "PT-1001",
          patientName: "Rahul Sharma",
          ward: "Ward 2 / Bed 204-A",
          enrollmentDate: "2026-10-15",
          currentPhase: "Phase 2: Active BP Titration & Telemetry",
          progress: 65,
          adherenceScore: "92%",
          lastReviewDate: "2026-11-28",
          nextMilestone: "Week 8 Cardiac Biomarkers & ECG Review",
          tasks: [
            { id: "PTK-101-1", title: "Baseline Dietary Sodium Counseling & Intake Assessment", dueDate: "Week 1", completed: true, completedAt: "2026-10-18", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-101-2", title: "Dual-Agent Antihypertensive Titration Reconciliation", dueDate: "Week 4", completed: true, completedAt: "2026-11-10", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-101-3", title: "Bi-Weekly Home Telemetry BP Log Evaluation", dueDate: "Week 6", completed: true, completedAt: "2026-11-24", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-101-4", title: "Week 8 Lipid Panel & Microalbuminuria Lab Review", dueDate: "Week 8", completed: false, completedAt: null, completedBy: null },
            { id: "PTK-101-5", title: "Final Cardiometabolic Outcome Attainment Evaluation", dueDate: "Week 16", completed: false, completedAt: null, completedBy: null }
          ],
          timeline: [
            { stage: "Stage 1: Intake & Baseline Biometrics", timing: "Weeks 1–2", status: "Completed", date: "Oct 20, 2026", details: "Initial metabolic panel and 24-hr ambulatory BP monitoring established." },
            { stage: "Stage 2: Medication Optimization & Tele-Monitoring", timing: "Weeks 3–6", status: "Completed", date: "Nov 24, 2026", details: "Amlodipine titrated; daily cellular cuff sync verified." },
            { stage: "Stage 3: Mid-Program Outcome Review", timing: "Weeks 7–10", status: "Active", date: "Current Phase", details: "Reviewing 7-day average BP and lifestyle compliance." },
            { stage: "Stage 4: Maintenance & Program Graduation", timing: "Weeks 11–16", status: "Upcoming", date: "Scheduled Jan 2027", details: "Final outpatient cardiology clearance and maintenance plan." }
          ],
          notes: [
            { id: "PNT-01", author: "Sarah Johnson, RN", date: "2026-11-28", category: "Progress Summary", text: "Rahul's resting systolic BP has improved from 168 to 138 mmHg over the past 4 weeks. Patient actively logs daily readings via bluetooth cuff." },
            { id: "PNT-02", author: "Dr. Rajesh Mehta, MD", date: "2026-11-15", category: "Physician Review", text: "Good tolerance to Amlodipine 5mg. Continue current track; repeat renal function at Week 8." }
          ]
        },
        {
          patientId: "PT-1003",
          patientName: "Amit Shah",
          ward: "Ward 3 / Bed 301-A",
          enrollmentDate: "2026-10-28",
          currentPhase: "Phase 1: Metabolic Baseline & Diet Intake",
          progress: 35,
          adherenceScore: "86%",
          lastReviewDate: "2026-11-20",
          nextMilestone: "Week 4 Fasting Glucose & Lipids Check",
          tasks: [
            { id: "PTK-103-1", title: "Metabolic Intake & Fasting Plasma Glucose Profiling", dueDate: "Week 1", completed: true, completedAt: "2026-11-02", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-103-2", title: "Dietary Carbohydrate Counting & Nutritionist Consultation", dueDate: "Week 2", completed: true, completedAt: "2026-11-12", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-103-3", title: "Week 4 Fasting Glucose & Lipid Panel Re-evaluation", dueDate: "Week 4", completed: false, completedAt: null, completedBy: null },
            { id: "PTK-103-4", title: "Self-Monitoring Glucose Log Reconciliation", dueDate: "Week 6", completed: false, completedAt: null, completedBy: null }
          ],
          timeline: [
            { stage: "Stage 1: Intake & Baseline Biometrics", timing: "Weeks 1–2", status: "Completed", date: "Nov 12, 2026", details: "Baseline labs and nutritional consultation finalized." },
            { stage: "Stage 2: Active Lifestyle & Medication Titration", timing: "Weeks 3–6", status: "Active", date: "Current Phase", details: "Monitoring post-prandial blood glucose logs." },
            { stage: "Stage 3: Mid-Program Outcome Review", timing: "Weeks 7–10", status: "Upcoming", date: "Dec 2026", details: "Assessment of glycemic variability." },
            { stage: "Stage 4: Program Graduation", timing: "Weeks 11–16", status: "Upcoming", date: "Feb 2027", details: "Outpatient self-management handover." }
          ],
          notes: [
            { id: "PNT-03", author: "Sarah Johnson, RN", date: "2026-11-20", category: "Adherence Check", text: "Patient demonstrated good understanding of carbohydrate counting; fasting blood sugar stabilizing." }
          ]
        }
      ]
    },
    {
      id: "PROG-102",
      hospital: "City General Hospital",
      name: "Cardiac Rehabilitation Track (12-Week)",
      category: "Cardiovascular Tele-Rehab",
      leadPhysician: "Dr. Sneha Shah, MD",
      primaryNurse: "Sarah Johnson, RN",
      duration: "12 Weeks",
      status: "Active",
      description: "Supervised exercise conditioning, telemetry ECG surveillance, beta-blocker titration, and heart failure self-management coaching.",
      targetOutcomes: [
        { metric: "Resting Heart Rate < 80 bpm", targetRate: 85, currentRate: 88, unit: "% of cohort" },
        { metric: "6-Minute Walk Test Distance > 350m", targetRate: 80, currentRate: 75, unit: "% of cohort" },
        { metric: "Zero 30-Day Cardiac Readmissions", targetRate: 95, currentRate: 96, unit: "% retention" }
      ],
      patients: [
        {
          patientId: "PT-1002",
          patientName: "Priya Patel",
          ward: "Cardiac Ward / Bed 105-B",
          enrollmentDate: "2026-11-01",
          currentPhase: "Phase 2: Supervised Exercise & Telemetry",
          progress: 50,
          adherenceScore: "95%",
          lastReviewDate: "2026-11-29",
          nextMilestone: "Week 6 Submaximal Exercise Tolerance Stress Test",
          tasks: [
            { id: "PTK-102-1", title: "Post-Discharge 12-Lead Baseline ECG & Echo Reconciliation", dueDate: "Week 1", completed: true, completedAt: "2026-11-05", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-102-2", title: "Continuous Wearable Patch Telemetry Verification", dueDate: "Week 2", completed: true, completedAt: "2026-11-12", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-102-3", title: "Week 4 Graded Bedside Ambulation Assessment", dueDate: "Week 4", completed: true, completedAt: "2026-11-26", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-102-4", title: "Week 6 Submaximal Exercise Stress Tolerance Test", dueDate: "Week 6", completed: false, completedAt: null, completedBy: null },
            { id: "PTK-102-5", title: "12-Week Independent Home Cardiac Maintenance Plan", dueDate: "Week 12", completed: false, completedAt: null, completedBy: null }
          ],
          timeline: [
            { stage: "Stage 1: Inpatient Telemetry & Early Mobilization", timing: "Weeks 1–2", status: "Completed", date: "Nov 12, 2026", details: "Continuous telemetry monitoring with resting HR titration." },
            { stage: "Stage 2: Supervised Conditioning & Aerobic Ramp", timing: "Weeks 3–6", status: "Active", date: "Current Phase", details: "Treadmill walking at 2.0 mph under wireless ECG oversight." },
            { stage: "Stage 3: Advanced Functional Conditioning", timing: "Weeks 7–10", status: "Upcoming", date: "Dec 2026", details: "Target heart rate zone conditioning." },
            { stage: "Stage 4: Program Graduation & Community Handover", timing: "Weeks 11–12", status: "Upcoming", date: "Jan 2027", details: "Final functional echocardiogram and outpatient sign-off." }
          ],
          notes: [
            { id: "PNT-04", author: "Sarah Johnson, RN", date: "2026-11-29", category: "Physical Rehab", text: "Completed 15 minutes of continuous telemetry ambulation. Resting pulse 74 bpm post rest. Zero dyspnea reported." },
            { id: "PNT-05", author: "Dr. Sneha Shah, MD", date: "2026-11-22", category: "Cardiology Review", text: "Metoprolol dosage well tolerated. Cleared for next exercise phase." }
          ]
        }
      ]
    },
    {
      id: "PROG-103",
      hospital: "City General Hospital",
      name: "Post-Surgical Enhanced Recovery Pathway (ERAS)",
      category: "Surgical Recovery",
      leadPhysician: "Dr. Vikram Joshi, MD",
      primaryNurse: "Sarah Johnson, RN",
      duration: "8 Weeks",
      status: "Active",
      description: "Multimodal analgesia, early ambulation protocols, wound healing surveillance, and thromboprophylaxis adherence.",
      targetOutcomes: [
        { metric: "Zero Surgical Site Infections", targetRate: 95, currentRate: 98, unit: "% cohort" },
        { metric: "Independent Ambulation by POD 3", targetRate: 90, currentRate: 92, unit: "% cohort" },
        { metric: "Satisfactory Pain Score (< 3/10)", targetRate: 85, currentRate: 84, unit: "% cohort" }
      ],
      patients: [
        {
          patientId: "PT-1004",
          patientName: "Neha Mehta",
          ward: "Post-Op / Bed 202-B",
          enrollmentDate: "2026-11-17",
          currentPhase: "Phase 1: Acute Post-Op Mobilization",
          progress: 40,
          adherenceScore: "94%",
          lastReviewDate: "2026-11-29",
          nextMilestone: "POD 14 Surgical Staple Removal & Wound Review",
          tasks: [
            { id: "PTK-103-1", title: "Early Post-Anesthesia Bedside Mobilization", dueDate: "Day 1", completed: true, completedAt: "2026-11-18", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-103-2", title: "Multimodal Analgesia & Opioid-Sparing Reconciliation", dueDate: "Day 3", completed: true, completedAt: "2026-11-20", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-103-3", title: "Surgical Incision Photographic Wound Healing Audit", dueDate: "Day 7", completed: false, completedAt: null, completedBy: null },
            { id: "PTK-103-4", title: "Final Outpatient Orthopedic Discharge Clearance", dueDate: "Week 8", completed: false, completedAt: null, completedBy: null }
          ],
          timeline: [
            { stage: "Stage 1: Immediate Inpatient Mobilization", timing: "Days 1–3", status: "Completed", date: "Nov 20, 2026", details: "Ambulation with walker achieved." },
            { stage: "Stage 2: Intermediate Wound Healing & Pain Titration", timing: "Weeks 1–2", status: "Active", date: "Current Phase", details: "Wound clean, staple line intact." },
            { stage: "Stage 3: Physical Therapy & Full Load Bearing", timing: "Weeks 3–6", status: "Upcoming", date: "Dec 2026", details: "Range of motion restoration." },
            { stage: "Stage 4: Surgical Program Graduation", timing: "Weeks 7–8", status: "Upcoming", date: "Jan 2027", details: "Final radiological union confirmation." }
          ],
          notes: [
            { id: "PNT-06", author: "Sarah Johnson, RN", date: "2026-11-29", category: "Wound Evaluation", text: "Incision dry with clean edges. Acetaminophen controlling baseline discomfort well." }
          ]
        }
      ]
    },
    {
      id: "PROG-104",
      hospital: "Medora Medical Center",
      name: "Stepdown Critical Care & Hemodynamic Recovery",
      category: "Stepdown ICU Transition",
      leadPhysician: "Dr. Ananya Roy, MD",
      primaryNurse: "Sarah Johnson, RN",
      duration: "6 Weeks",
      status: "Active",
      description: "Close hemodynamic surveillance, invasive line stepdown weaning, fluid balance optimization, and mobility recovery.",
      targetOutcomes: [
        { metric: "MAP Stability > 65 mmHg without pressors", targetRate: 90, currentRate: 88, unit: "% of cohort" },
        { metric: "Central Line Removal within 48h", targetRate: 95, currentRate: 95, unit: "% of cohort" }
      ],
      patients: [
        {
          patientId: "PT-1006",
          patientName: "Vikram Malhotra",
          ward: "Stepdown ICU / Bed 102-B",
          enrollmentDate: "2026-11-15",
          currentPhase: "Phase 1: Hemodynamic Stabilization",
          progress: 45,
          adherenceScore: "90%",
          lastReviewDate: "2026-11-29",
          nextMilestone: "Stepdown to General Medical Ward",
          tasks: [
            { id: "PTK-104-1", title: "Continuous Arterial Line Blood Pressure Weaning", dueDate: "Day 2", completed: true, completedAt: "2026-11-17", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-104-2", title: "Daily Electrolyte & Fluid Balance Audit", dueDate: "Day 4", completed: true, completedAt: "2026-11-22", completedBy: "Sarah Johnson, RN" },
            { id: "PTK-104-3", title: "Stepdown Transfer Readiness Assessment", dueDate: "Week 2", completed: false, completedAt: null, completedBy: null }
          ],
          timeline: [
            { stage: "Stage 1: Acute Hemodynamic Stabilization", timing: "Week 1", status: "Completed", date: "Nov 22, 2026", details: "Pressors successfully weaned." },
            { stage: "Stage 2: Mobilization & Stepdown Prep", timing: "Weeks 2–3", status: "Active", date: "Current Phase", details: "Evaluating floor transfer criteria." },
            { stage: "Stage 3: Outpatient Stepdown Clearance", timing: "Weeks 4–6", status: "Upcoming", date: "Dec 2026", details: "Final cardiology review." }
          ],
          notes: [
            { id: "PNT-07", author: "Sarah Johnson, RN", date: "2026-11-29", category: "ICU Stepdown", text: "Patient's MAP stabilized at 72 mmHg on room air. Mobility improving." }
          ]
        }
      ]
    }
  ],

  // Comprehensive Read-Only Audit & Activity Repositories (NUR-P1-026)
  // Immutable forensic logs across consultations, tasks, MAR meds, vitals, logins and activity
  auditLogs: [
    { id: "AUD-1001", hospital: "City General Hospital", timestamp: "2026-11-20 07:02 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Workstation Login", module: "Authentication", patientId: "-", patientName: "-", details: "Workstation terminal auto-authenticated successfully (Terminal: WARD2-PC04, IP: 10.14.2.44)", terminal: "WARD2-PC04", hash: "SHA256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069" },
    { id: "AUD-1002", hospital: "City General Hospital", timestamp: "2026-11-20 07:05 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Shift Start Check-in", module: "Shift Management", patientId: "-", patientName: "-", details: "Commenced Day Shift (07:00 – 15:30) at City General Hospital. Shift handover notes verified.", terminal: "WARD2-PC04", hash: "SHA256:9a32c25e836104bcbfbc775e7a9e69df8b1a8f94676644fcfb6131c7980e189f" },
    { id: "AUD-1003", hospital: "City General Hospital", timestamp: "2026-11-20 07:45 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Medication Administered", module: "MAR", patientId: "PT-1001", patientName: "Rahul Sharma", details: "Administered Amlodipine 5mg PO. Scheduled dose verified; bedside bar-code confirmed.", terminal: "WOW-CART-01", hash: "SHA256:4d7a8d5628e8a60f6448375e3c7965df8b1a8f94676644fcfb6131c7980e774a" },
    { id: "AUD-1004", hospital: "City General Hospital", timestamp: "2026-11-20 08:01 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Vital Signs Recorded", module: "Vital Signs", patientId: "PT-1001", patientName: "Rahul Sharma", details: "Entered BP 168/98 mmHg, Pulse 92 bpm, SpO2 97%, Temp 98.6F. Hypertensive urgency protocol flagged.", terminal: "BEDSIDE-204A", hash: "SHA256:3b8c9d0124e8a60f6448375e3c7965df8b1a8f94676644fcfb6131c7980e123c" },
    { id: "AUD-1005", hospital: "City General Hospital", timestamp: "2026-11-20 08:15 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Emergency Alert Escalated", module: "Emergency Alerts", patientId: "PT-1001", patientName: "Rahul Sharma", details: "Critical hypertensive alert escalated to Dr. Rajesh Mehta via STAT Pager. Awaiting bedside evaluation.", terminal: "WARD2-PC04", hash: "SHA256:1f9e8a7d6c5b4a392817263544a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5" },
    { id: "AUD-1006", hospital: "City General Hospital", timestamp: "2026-11-20 08:35 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Consultation Triage Update", module: "Patient Queue", patientId: "PT-1003", patientName: "Amit Shah", details: "Pre-consultation observations completed. Patient marked 'Ready for Consultation' with Dr. Anita Patel.", terminal: "TRIAGE-DESK-01", hash: "SHA256:6e5d4c3b2a10f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a39281726" },
    { id: "AUD-1007", hospital: "City General Hospital", timestamp: "2026-11-20 08:50 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Specialist Referral Created", module: "Referrals", patientId: "PT-1002", patientName: "Priya Patel", details: "Outpatient Cardiology referral dossier prepared for Dr. Sneha Shah. Generated official referral letter PDF.", terminal: "WARD2-PC04", hash: "SHA256:5d4c3b2a10f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a3928172637" },
    { id: "AUD-1008", hospital: "City General Hospital", timestamp: "2026-11-20 09:10 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Nursing Task Completed", module: "Tasks", patientId: "PT-1005", patientName: "Suresh Raina", details: "Completed Inpatient Nebulization Therapy task. Patient tolerated bronchodilator with improved peak flow.", terminal: "BEDSIDE-208B", hash: "SHA256:4c3b2a10f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a392817263748" },
    { id: "AUD-1009", hospital: "City General Hospital", timestamp: "2026-11-20 09:30 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Clinical Document Uploaded", module: "Documents", patientId: "PT-1004", patientName: "Neha Mehta", details: "Uploaded post-op wound progress image and surgical checklist. Linked to Encounter ENC-2026-119.", terminal: "MOBILE-TABLET-03", hash: "SHA256:3b2a10f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a39281726374859" },
    { id: "AUD-1010", hospital: "City General Hospital", timestamp: "2026-11-20 09:45 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Patient Education Charted", module: "Patient Education", patientId: "PT-1001", patientName: "Rahul Sharma", details: "Recorded 1-on-1 diet counseling on sodium reduction (<2000mg/day) and hypertensive warning signs.", terminal: "WARD2-PC04", hash: "SHA256:2a10f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a3928172637485960" },
    { id: "AUD-1011", hospital: "City General Hospital", timestamp: "2026-11-20 10:15 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Consent Verification", module: "Consent", patientId: "PT-1002", patientName: "Priya Patel", details: "Verified active patient data consent directive for specialist sharing. Status: Full Medical Access Granted.", terminal: "WARD2-PC04", hash: "SHA256:10f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a392817263748596071" },
    { id: "AUD-1012", hospital: "Medora Medical Center", timestamp: "2026-11-19 03:00 PM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Workstation Login", module: "Authentication", patientId: "-", patientName: "-", details: "Terminal authentication verified at Medora Medical Center Stepdown Unit (Terminal: MMC-ICU-02).", terminal: "MMC-ICU-02", hash: "SHA256:0f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a39281726374859607182" },
    { id: "AUD-1013", hospital: "Medora Medical Center", timestamp: "2026-11-19 03:25 PM", user: "Sarah Johnson, RN", staffId: "NUR-1024", action: "Vital Signs Recorded", module: "Vital Signs", patientId: "PT-1006", patientName: "Vikram Malhotra", details: "Entered BP 84/52 mmHg, Pulse 116 bpm, SpO2 95%. Post-op hypotensive collapse protocol triggered.", terminal: "MMC-ICU-02", hash: "SHA256:f9e8d7c6b5a4938271605f4e3d2c1b0a9f8e7d6c5b4a3928172637485960718293" }
  ],

  // Task Audit History (NUR-P1-026)
  taskAuditHistory: [
    { id: "TSK-AUD-01", hospital: "City General Hospital", taskId: "TSK-201", patientId: "PT-1001", patientName: "Rahul Sharma", ward: "Ward 2 / Bed 204-A", title: "Morning Vitals & Neuro Check", category: "Vital Signs", priority: "High", startedAt: "07:50 AM", completedAt: "08:05 AM", completedBy: "Sarah Johnson, RN", notes: "Vitals taken. Systolic BP 168 mmHg confirmed on second reading; attending alerted.", status: "Completed" },
    { id: "TSK-AUD-02", hospital: "City General Hospital", taskId: "TSK-202", patientId: "PT-1002", patientName: "Priya Patel", ward: "Cardiac Ward / Bed 105-B", title: "Cardiac Telemetry Patch Placement", category: "Cardiac Monitoring", priority: "High", startedAt: "08:15 AM", completedAt: "08:35 AM", completedBy: "Sarah Johnson, RN", notes: "Electrodes placed; wireless telemetry pairing verified with central monitoring console.", status: "Completed" },
    { id: "TSK-AUD-03", hospital: "City General Hospital", taskId: "TSK-205", patientId: "PT-1005", patientName: "Suresh Raina", ward: "Ward 2 / Bed 208-B", title: "Inpatient Nebulization Therapy", category: "Medication", priority: "Urgent", startedAt: "09:00 AM", completedAt: "09:18 AM", completedBy: "Sarah Johnson, RN", notes: "Duoneb nebulization given per standing order. Wheezing improved bilaterally.", status: "Completed" },
    { id: "TSK-AUD-04", hospital: "City General Hospital", taskId: "TSK-208", patientId: "PT-1004", patientName: "Neha Mehta", ward: "Post-Op / Bed 202-B", title: "Post-Operative Wound Dressing", category: "Wound Care", priority: "Normal", startedAt: "09:20 AM", completedAt: "09:40 AM", completedBy: "Sarah Johnson, RN", notes: "Dressing changed with sterile technique. Incision clean, dry, and intact.", status: "Completed" },
    { id: "TSK-AUD-05", hospital: "City General Hospital", taskId: "TSK-210", patientId: "PT-1003", patientName: "Amit Shah", ward: "Ward 3 / Bed 301-A", title: "Pre-Consultation Clinical Intake", category: "Triage", priority: "Normal", startedAt: "08:25 AM", completedAt: "08:42 AM", completedBy: "Sarah Johnson, RN", notes: "Temperature, SpO2, and baseline history documented. Patient escorted to consultation room.", status: "Completed" },
    { id: "TSK-AUD-06", hospital: "Medora Medical Center", taskId: "TSK-215", patientId: "PT-1006", patientName: "Vikram Malhotra", ward: "Stepdown ICU / Bed 102-B", title: "Post-Vascular Fluid Challenge", category: "Critical Care", priority: "High", startedAt: "03:10 PM", completedAt: "03:40 PM", completedBy: "Sarah Johnson, RN", notes: "500ml Normal Saline bolus administered over 30 mins. BP stabilized to 102/64 mmHg.", status: "Completed" },
    { id: "TSK-AUD-07", hospital: "Medora Medical Center", taskId: "TSK-218", patientId: "PT-1007", patientName: "Sunita Verma", ward: "Ward 1 / Bed 104-A", title: "Bedside Glucose & Hypo Management", category: "Diabetic Care", priority: "Urgent", startedAt: "11:15 AM", completedAt: "11:35 AM", completedBy: "Sarah Johnson, RN", notes: "Fingerstick glucose 48 mg/dL responded to oral fast carbs. Re-check 94 mg/dL at 15 mins.", status: "Completed" }
  ],

  // Medication Administration Audit History (NUR-P1-026)
  medicationAuditHistory: [
    { id: "MED-AUD-01", hospital: "City General Hospital", patientId: "PT-1001", patientName: "Rahul Sharma", ward: "Ward 2 / Bed 204-A", medName: "Amlodipine", dosage: "5 mg", route: "Oral (PO)", scheduledTime: "08:00 AM", administeredTime: "07:45 AM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Sister Sunita Rao, RN", lotNo: "LOT-AML-8821", notes: "Pre-administration BP 168/98 mmHg confirmed. Patient swallowed tablet with water." },
    { id: "MED-AUD-02", hospital: "City General Hospital", patientId: "PT-1002", patientName: "Priya Patel", ward: "Cardiac Ward / Bed 105-B", medName: "Metoprolol Succinate", dosage: "25 mg", route: "Oral (PO)", scheduledTime: "08:00 AM", administeredTime: "08:02 AM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Michael Chang, RN", lotNo: "LOT-MET-9014", notes: "Resting pulse 76 bpm verified prior to administration. No bradycardia contraindication." },
    { id: "MED-AUD-03", hospital: "City General Hospital", patientId: "PT-1004", patientName: "Neha Mehta", ward: "Post-Op / Bed 202-B", medName: "Acetaminophen IV", dosage: "1000 mg", route: "Intravenous (IVPB)", scheduledTime: "09:00 AM", administeredTime: "08:55 AM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Self-certified (Bar-code scanned)", lotNo: "LOT-APAP-4410", notes: "Infused over 15 minutes via peripheral line. Breakthrough post-op surgical pain." },
    { id: "MED-AUD-04", hospital: "City General Hospital", patientId: "PT-1005", patientName: "Suresh Raina", ward: "Ward 2 / Bed 208-B", medName: "Ipratropium-Albuterol (Duoneb)", dosage: "3 mL", route: "Inhalation / Nebulizer", scheduledTime: "09:00 AM", administeredTime: "09:05 AM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Sister Sunita Rao, RN", lotNo: "LOT-DUO-1209", notes: "Delivered via oxygen nebulizer mask at 6 L/min. Tolerated with zero bronchospasm." },
    { id: "MED-AUD-05", hospital: "City General Hospital", patientId: "PT-1003", patientName: "Amit Shah", ward: "Ward 3 / Bed 301-A", medName: "Pantoprazole", dosage: "40 mg", route: "Oral (PO)", scheduledTime: "07:30 AM", administeredTime: "07:35 AM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Self-certified (Bar-code scanned)", lotNo: "LOT-PAN-7732", notes: "Taken 30 minutes before morning breakfast." },
    { id: "MED-AUD-06", hospital: "Medora Medical Center", patientId: "PT-1006", patientName: "Vikram Malhotra", ward: "Stepdown ICU / Bed 102-B", medName: "0.9% Normal Saline Bolus", dosage: "500 mL", route: "IV Infusion", scheduledTime: "03:15 PM", administeredTime: "03:15 PM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Dr. Ananya Roy, MD", lotNo: "LOT-NS-9912", notes: "STAT emergency fluid challenge for post-op hypotension. Pressure bag utilized." },
    { id: "MED-AUD-07", hospital: "Medora Medical Center", patientId: "PT-1007", patientName: "Sunita Verma", ward: "Ward 1 / Bed 104-A", medName: "Glucagon Emergency Kit", dosage: "1 mg", route: "Intramuscular (IM)", scheduledTime: "11:20 AM", administeredTime: "11:22 AM", administeredBy: "Sarah Johnson, RN", status: "Given", witness: "Dr. David Kim, MD", lotNo: "LOT-GLU-0034", notes: "Administered for acute symptomatic hypoglycemia. Followed with oral carbohydrates." }
  ],

  // Vital Signs Entry Audit History (NUR-P1-026)
  vitalAuditHistory: [
    { id: "VIT-AUD-01", hospital: "City General Hospital", patientId: "PT-1001", patientName: "Rahul Sharma", ward: "Ward 2 / Bed 204-A", recordedAt: "2026-11-20 08:01 AM", recordedBy: "Sarah Johnson, RN", bp: "168/98 mmHg", pulse: "92 bpm", spo2: "97%", temp: "98.6 °F", respRate: "18 /min", map: "121 mmHg", painScore: "3/10", notes: "Patient in semi-fowler position. Occipital headache reported. Escalated to attending." },
    { id: "VIT-AUD-02", hospital: "City General Hospital", patientId: "PT-1002", patientName: "Priya Patel", ward: "Cardiac Ward / Bed 105-B", recordedAt: "2026-11-20 07:15 AM", recordedBy: "Sarah Johnson, RN", bp: "124/82 mmHg", pulse: "104 bpm", spo2: "92%", temp: "98.4 °F", respRate: "24 /min", map: "96 mmHg", painScore: "1/10", notes: "Telemetry desaturation detected. Titrated O2 to 2L nasal cannula." },
    { id: "VIT-AUD-03", hospital: "City General Hospital", patientId: "PT-1003", patientName: "Amit Shah", ward: "Ward 3 / Bed 301-A", recordedAt: "2026-11-20 08:30 AM", recordedBy: "Sarah Johnson, RN", bp: "118/76 mmHg", pulse: "74 bpm", spo2: "99%", temp: "98.2 °F", respRate: "16 /min", map: "90 mmHg", painScore: "0/10", notes: "Routine morning vitals prior to medical rounds. Normal baseline." },
    { id: "VIT-AUD-04", hospital: "City General Hospital", patientId: "PT-1004", patientName: "Neha Mehta", ward: "Post-Op / Bed 202-B", recordedAt: "2026-11-20 09:15 AM", recordedBy: "Sarah Johnson, RN", bp: "128/80 mmHg", pulse: "82 bpm", spo2: "98%", temp: "99.1 °F", respRate: "18 /min", map: "96 mmHg", painScore: "6/10", notes: "Post-op incision pain. Analgesic administered; pain reassessed at 45 mins (2/10)." },
    { id: "VIT-AUD-05", hospital: "City General Hospital", patientId: "PT-1005", patientName: "Suresh Raina", ward: "Ward 2 / Bed 208-B", recordedAt: "2026-11-20 09:00 AM", recordedBy: "Sarah Johnson, RN", bp: "132/84 mmHg", pulse: "88 bpm", spo2: "94%", temp: "98.7 °F", respRate: "22 /min", map: "100 mmHg", painScore: "2/10", notes: "Pre-nebulization observations. Wheezing on expiration noted." },
    { id: "VIT-AUD-06", hospital: "Medora Medical Center", patientId: "PT-1006", patientName: "Vikram Malhotra", ward: "Stepdown ICU / Bed 102-B", recordedAt: "2026-11-19 03:05 PM", recordedBy: "Sarah Johnson, RN", bp: "84/52 mmHg", pulse: "116 bpm", spo2: "95%", temp: "97.9 °F", respRate: "26 /min", map: "62 mmHg", painScore: "4/10", notes: "Acute post-op hypotension. Code team notified. Fluid bolus initiated." },
    { id: "VIT-AUD-07", hospital: "Medora Medical Center", patientId: "PT-1007", patientName: "Sunita Verma", ward: "Ward 1 / Bed 104-A", recordedAt: "2026-11-19 11:10 AM", recordedBy: "Sarah Johnson, RN", bp: "110/70 mmHg", pulse: "98 bpm", spo2: "98%", temp: "98.5 °F", respRate: "18 /min", map: "83 mmHg", painScore: "1/10", notes: "Diaphoresis and hand tremors. Blood glucose 48 mg/dL." }
  ],

  // Login & Session History (NUR-P1-026)
  loginHistory: [
    { id: "LOG-AUD-01", hospital: "City General Hospital", timestamp: "2026-11-20 07:02 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", terminal: "WARD2-PC04", ipAddress: "10.14.2.44", authMethod: "Biometric Touch ID & SmartCard", sessionDuration: "Active (Current Session)", status: "Authorized", eventType: "Workstation Sign-In" },
    { id: "LOG-AUD-02", hospital: "City General Hospital", timestamp: "2026-11-19 03:30 PM", user: "Sarah Johnson, RN", staffId: "NUR-1024", terminal: "WARD2-PC04", ipAddress: "10.14.2.44", authMethod: "SmartCard PIN", sessionDuration: "8.5 Hours", status: "Terminated", eventType: "Normal Shift Logout" },
    { id: "LOG-AUD-03", hospital: "City General Hospital", timestamp: "2026-11-19 07:01 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", terminal: "WARD2-PC04", ipAddress: "10.14.2.44", authMethod: "Biometric Touch ID & SmartCard", sessionDuration: "8.5 Hours", status: "Completed", eventType: "Workstation Sign-In" },
    { id: "LOG-AUD-04", hospital: "Medora Medical Center", timestamp: "2026-11-18 02:45 PM", user: "Sarah Johnson, RN", staffId: "NUR-1024", terminal: "MMC-ICU-02", ipAddress: "10.18.5.12", authMethod: "Biometric Touch ID", sessionDuration: "4.2 Hours", status: "Terminated", eventType: "Shift Sign-Out" },
    { id: "LOG-AUD-05", hospital: "Medora Medical Center", timestamp: "2026-11-18 10:30 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", terminal: "MMC-ICU-02", ipAddress: "10.18.5.12", authMethod: "Biometric Touch ID", sessionDuration: "4.2 Hours", status: "Completed", eventType: "Facility Transfer Sign-In" },
    { id: "LOG-AUD-06", hospital: "City General Hospital", timestamp: "2026-11-18 10:15 AM", user: "Sarah Johnson, RN", staffId: "NUR-1024", terminal: "WARD2-PC04", ipAddress: "10.14.2.44", authMethod: "Workstation Inactivity Lock", sessionDuration: "3.2 Hours", status: "Terminated", eventType: "Inactivity Auto-Lock" }
  ],

  // 6 Fictional Clinical Conversations for Secure Clinical Messaging
  // =========================================================================
  // SECURE CLINICAL MESSAGING DIRECTORY (NUR-P1-018: 7 CARE TEAM CHANNELS)
  // =========================================================================
  conversations: [
    {
      id: "conv-1",
      contactId: "DOC-01",
      contactName: "Dr. Rajesh Mehta",
      role: "Senior Consultant",
      dept: "General Medicine",
      category: "Doctors",
      avatarText: "RM",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 11001",
      email: "r.mehta@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1001", name: "Rahul Sharma", condition: "Hypertension / Ward 2" },
        { id: "PT-1005", name: "Suresh Raina", condition: "Bronchial Asthma / Ward 2" }
      ],
      unread: 1,
      lastMessage: "Please update Rahul Sharma's latest vitals before the consultation.",
      lastTime: "08:24 AM",
      history: [
        { id: "msg-101", fromMe: false, sender: "Dr. Rajesh Mehta", text: "Good morning Sister Sunita. I will be doing rounds on Ward 2 shortly.", time: "08:15 AM", date: "Today" },
        { id: "msg-102", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Good morning Dr. Mehta. Ward 2 is ready. Rahul Sharma (Bed 204-A) had an elevated morning reading.", time: "08:18 AM", date: "Today" },
        { id: "msg-103", fromMe: false, sender: "Dr. Rajesh Mehta", text: "Please update Rahul Sharma's latest vitals before the consultation.", time: "08:24 AM", date: "Today" }
      ]
    },
    {
      id: "conv-2",
      contactId: "DOC-02",
      contactName: "Dr. Sneha Shah",
      role: "Interventional Cardiologist",
      dept: "Cardiology & CCU",
      category: "Doctors",
      avatarText: "SS",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 11002",
      email: "s.shah@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1002", name: "Priya Patel", condition: "Sinus Tachycardia / Room 108-B" }
      ],
      unread: 0,
      lastMessage: "Telemetry trace looks stable post-medication. Thanks Sister Sunita.",
      lastTime: "Yesterday",
      history: [
        { id: "msg-201", fromMe: false, sender: "Dr. Sneha Shah", text: "Hi Sister Sunita, did Priya Patel receive her morning dose of Metoprolol?", time: "Yesterday, 09:15 AM", date: "Yesterday" },
        { id: "msg-202", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Yes Dr. Shah, administered at 08:30 AM after checking resting HR (74 bpm).", time: "Yesterday, 09:20 AM", date: "Yesterday" },
        { id: "msg-203", fromMe: false, sender: "Dr. Sneha Shah", text: "Telemetry trace looks stable post-medication. Thanks Sister Sunita.", time: "Yesterday, 09:45 AM", date: "Yesterday" }
      ]
    },
    {
      id: "conv-3",
      contactId: "DOC-03",
      contactName: "Dr. Anita Patel",
      role: "Pulmonology Specialist",
      dept: "Pulmonology & Respiratory Care",
      category: "Doctors",
      avatarText: "AP",
      online: false,
      hospital: "City General Hospital",
      phone: "+91 98765 11003",
      email: "a.patel@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1003", name: "Amit Verma", condition: "Post-Op Spirometry / Ward 3" }
      ],
      unread: 0,
      lastMessage: "Great. Continue current bronchodilator nebulization schedule.",
      lastTime: "Yesterday",
      history: [
        { id: "msg-301", fromMe: false, sender: "Dr. Anita Patel", text: "Sister Sunita, how is Amit Verma tolerating room air after extubation?", time: "Yesterday, 02:10 PM", date: "Yesterday" },
        { id: "msg-302", fromMe: true, sender: "Sister Sunita Rao, RN", text: "He is doing well on 2L nasal cannula; SpO2 steady at 96%.", time: "Yesterday, 02:15 PM", date: "Yesterday" },
        { id: "msg-303", fromMe: false, sender: "Dr. Anita Patel", text: "Great. Continue current bronchodilator nebulization schedule.", time: "Yesterday, 02:18 PM", date: "Yesterday" }
      ]
    },
    {
      id: "conv-4",
      contactId: "PHARM-TEAM",
      contactName: "Clinical Pharmacy Team",
      role: "Central Inpatient Pharmacy & Compounding",
      dept: "Pharmacy Services",
      category: "Pharmacists",
      avatarText: "PH",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 22001",
      email: "pharmacy.inpatient@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1004", name: "Neha Mehta", condition: "Enoxaparin 40mg SubQ" },
        { id: "PT-1001", name: "Rahul Sharma", condition: "Amlodipine 5mg & Metformin 500mg" }
      ],
      unread: 0,
      lastMessage: "Medication batch verified and dispatched via pneumatic tube to Ward 2.",
      lastTime: "09:05 AM",
      history: [
        { id: "msg-401", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Good morning Pharmacy. Requesting urgent verification of STAT IV Ceftriaxone for Bed 405-B.", time: "08:50 AM", date: "Today" },
        { id: "msg-402", fromMe: false, sender: "Clinical Pharmacy Team", text: "Medication batch verified and dispatched via pneumatic tube to Ward 2.", time: "09:05 AM", date: "Today" }
      ]
    },
    {
      id: "conv-5",
      contactId: "LAB-TEAM",
      contactName: "Laboratory & Pathology Staff",
      role: "Pathology & Diagnostic Specimen Labs",
      dept: "Clinical Pathology",
      category: "Laboratory Staff",
      avatarText: "LB",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 22002",
      email: "lab.pathology@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1001", name: "Rahul Sharma", condition: "CMP Specimen Analyzer Run" },
        { id: "PT-1002", name: "Priya Patel", condition: "STAT Troponin T & CK-MB" }
      ],
      unread: 0,
      lastMessage: "Serum electrolytes completed. Critical values phoned directly to Dr. Sneha Shah.",
      lastTime: "09:42 AM",
      history: [
        { id: "msg-501", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Specimen canister LAB-402 sent on wet ice. Please verify receipt for STAT Troponin.", time: "09:12 AM", date: "Today" },
        { id: "msg-502", fromMe: false, sender: "Laboratory & Pathology Staff", text: "Serum electrolytes completed. Critical values phoned directly to Dr. Sneha Shah.", time: "09:42 AM", date: "Today" }
      ]
    },
    {
      id: "conv-6",
      contactId: "RAD-TEAM",
      contactName: "Radiology Staff & Imaging Suite",
      role: "Diagnostic Radiology & Imaging Operations",
      dept: "Radiology & Nuclear Medicine",
      category: "Radiology Staff",
      avatarText: "RD",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 22003",
      email: "radiology.imaging@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1004", name: "Neha Mehta", condition: "Chest X-Ray PA & Lateral" },
        { id: "PT-1005", name: "Suresh Raina", condition: "High-Resolution CT Chest" }
      ],
      unread: 1,
      lastMessage: "Bedside portable Chest X-Ray technician is en route to Room 405-B.",
      lastTime: "10:10 AM",
      history: [
        { id: "msg-601", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Hello Radiology. Patient in Bed 405-B is prepped for portable Chest X-Ray. Please confirm technician dispatch.", time: "09:55 AM", date: "Today" },
        { id: "msg-602", fromMe: false, sender: "Radiology Staff & Imaging Suite", text: "Bedside portable Chest X-Ray technician is en route to Room 405-B.", time: "10:10 AM", date: "Today" }
      ]
    },
    {
      id: "conv-7",
      contactId: "ALLIED-TEAM",
      contactName: "Allied Health Professionals",
      role: "Physiotherapy, Nutrition & Respiratory Therapy",
      dept: "Rehabilitation & Allied Health",
      category: "Allied Health Professionals",
      avatarText: "AH",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 22004",
      email: "allied.health@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1001", name: "Rahul Sharma", condition: "DASH Diet Education Session" },
        { id: "PT-1004", name: "Neha Mehta", condition: "Post-Op Early Ambulation" }
      ],
      unread: 0,
      lastMessage: "Inpatient PT completed for Neha Mehta; assisted ambulation 50 meters tolerated well.",
      lastTime: "10:30 AM",
      history: [
        { id: "msg-701", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Hi Mark (PT Lead), Neha Mehta in Room 405-B received morning analgesia and is ready for ambulation.", time: "10:00 AM", date: "Today" },
        { id: "msg-702", fromMe: false, sender: "Allied Health Professionals", text: "Inpatient PT completed for Neha Mehta; assisted ambulation 50 meters tolerated well.", time: "10:30 AM", date: "Today" }
      ]
    },
    {
      id: "conv-8",
      contactId: "ADMIN-TEAM",
      contactName: "Hospital Administration",
      role: "Bed Management, Admissions & Patient Operations",
      dept: "Operations & Patient Services",
      category: "Hospital Administration",
      avatarText: "AD",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 22005",
      email: "operations.admin@citygen.org",
      encryptionStatus: "AES-256 E2EE Clinical Tunnel Active",
      sharedPatients: [
        { id: "PT-1011", name: "Pooja Joshi", condition: "Incoming Transfer from Emergency" }
      ],
      unread: 0,
      lastMessage: "Bed 205-A in General Medicine marked sanitized and available for incoming transfer.",
      lastTime: "10:45 AM",
      history: [
        { id: "msg-801", fromMe: false, sender: "Hospital Administration", text: "Bed 205-A in General Medicine marked sanitized and available for incoming transfer from ED.", time: "10:40 AM", date: "Today" },
        { id: "msg-802", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Understood. Nursing station alerted; clean linen and suction equipment verified.", time: "10:45 AM", date: "Today" }
      ]
    },
    {
      id: "conv-9",
      contactId: "PAT-1001",
      contactName: "Rahul Sharma (Assigned Patient)",
      role: "Inpatient Bed 204-A (Patient Portal Active)",
      dept: "Patient Secure Channel",
      category: "Assigned Patients (if enabled)",
      avatarText: "RS",
      online: true,
      hospital: "City General Hospital",
      phone: "+91 98765 33001",
      email: "rahul.sharma@medora-patient.me",
      encryptionStatus: "AES-256 E2EE Patient-Nurse Channel Active",
      sharedPatients: [
        { id: "PT-1001", name: "Rahul Sharma", condition: "Room 204-A / Hypertension" }
      ],
      unread: 1,
      lastMessage: "Sister, can I take my morning diabetic snack before the doctor rounds?",
      lastTime: "10:55 AM",
      history: [
        { id: "msg-901", fromMe: false, sender: "Rahul Sharma (Patient)", text: "Good morning Sister Sunita. My blood pressure reading on the screen was 136/84.", time: "09:30 AM", date: "Today" },
        { id: "msg-902", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Good morning Mr. Sharma! That is a very good improvement from yesterday. Please stay resting in bed.", time: "09:35 AM", date: "Today" },
        { id: "msg-903", fromMe: false, sender: "Rahul Sharma (Patient)", text: "Sister, can I take my morning diabetic snack before the doctor rounds?", time: "10:55 AM", date: "Today" }
      ]
    },
    {
      id: "conv-10",
      contactId: "PAT-1002",
      contactName: "Priya Patel (Assigned Patient)",
      role: "Inpatient Room 108-B (Patient Portal Active)",
      dept: "Patient Secure Channel",
      category: "Assigned Patients (if enabled)",
      avatarText: "PP",
      online: false,
      hospital: "City General Hospital",
      phone: "+91 98765 33002",
      email: "priya.patel@medora-patient.me",
      encryptionStatus: "AES-256 E2EE Patient-Nurse Channel Active",
      sharedPatients: [
        { id: "PT-1002", name: "Priya Patel", condition: "Room 108-B / Cardiac Rehab" }
      ],
      unread: 0,
      lastMessage: "Thank you Sister Sunita for explaining the telemetry patch instructions.",
      lastTime: "Yesterday",
      history: [
        { id: "msg-1001", fromMe: true, sender: "Sister Sunita Rao, RN", text: "Hello Priya, Dr. Shah has scheduled a virtual consultation for 2:00 PM today.", time: "Yesterday, 04:00 PM", date: "Yesterday" },
        { id: "msg-1002", fromMe: false, sender: "Priya Patel (Patient)", text: "Thank you Sister Sunita for explaining the telemetry patch instructions.", time: "Yesterday, 04:15 PM", date: "Yesterday" }
      ]
    }
  ],


  // Remote Patient Monitoring (RPM) Datasets (NUR-P1-028)
  // Continuous home IoT telemetry, cellular cuffs, BLE oximeters, and in-facility baseline comparisons
  rpmReadings: [
    {
      id: "RPM-RD-801",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 08:30 AM",
      source: "device_home",
      deviceModel: "Omron HEM-9200T Cellular Blood Pressure Monitor",
      deviceId: "IOT-BP-8812",
      connectionType: "Cellular 4G LTE Direct",
      batteryPct: 88,
      metrics: { bp: "158/96", systolic: 158, diastolic: 96, pulse: 88, spo2: 96, glucose: 142, weightLbs: 184.2, temp: 98.4 },
      flaggedAlert: true,
      alertSeverity: "WARNING",
      alertReason: "Systolic BP spike > 150 mmHg at home morning rest",
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Under Review"
    },
    {
      id: "RPM-RD-802",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      hospital: "City General Hospital",
      timestamp: "2026-11-28 10:15 AM",
      source: "clinical_facility",
      deviceModel: "Welch Allyn Connex Spot Vital Monitor #WA-8831",
      deviceId: "FAC-VIT-041",
      connectionType: "Hospital Clinical Intranet (Ethernet/WPA2-Enterprise)",
      batteryPct: 100,
      metrics: { bp: "134/82", systolic: 134, diastolic: 82, pulse: 74, spo2: 98, glucose: 128, weightLbs: 181.0, temp: 98.6 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: true,
      verifiedBy: "Sarah Johnson, RN [License #RN-884920]",
      verificationLocation: "Cardiology Stepdown Clinic Bay 4B",
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-803",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      hospital: "City General Hospital",
      timestamp: "2026-11-29 08:15 AM",
      source: "device_home",
      deviceModel: "Omron HEM-9200T Cellular Blood Pressure Monitor",
      deviceId: "IOT-BP-8812",
      connectionType: "Cellular 4G LTE Direct",
      batteryPct: 91,
      metrics: { bp: "152/94", systolic: 152, diastolic: 94, pulse: 84, spo2: 97, glucose: 138, weightLbs: 183.6, temp: 98.5 },
      flaggedAlert: true,
      alertSeverity: "WARNING",
      alertReason: "Persistent systolic elevation > 150 mmHg",
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-804",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 07:45 AM",
      source: "device_home",
      deviceModel: "Masimo MightySat BLE Continuous Pulse Oximeter",
      deviceId: "IOT-SPO2-3310",
      connectionType: "BLE Home Hub Gateway Direct",
      batteryPct: 76,
      metrics: { bp: "136/84", systolic: 136, diastolic: 84, pulse: 112, spo2: 91, glucose: 114, weightLbs: 138.4, temp: 98.9 },
      flaggedAlert: true,
      alertSeverity: "CRITICAL",
      alertReason: "Nocturnal desaturation SpO2 91% with sinus tachycardia 112 bpm",
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Under Review"
    },
    {
      id: "RPM-RD-805",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-27 02:30 PM",
      source: "clinical_facility",
      deviceModel: "Philips IntelliVue Bedside Clinical Station #PH-4412",
      deviceId: "FAC-MON-102",
      connectionType: "Hospital Clinical Intranet (Ethernet/WPA2-Enterprise)",
      batteryPct: 100,
      metrics: { bp: "128/78", systolic: 128, diastolic: 78, pulse: 82, spo2: 97, glucose: 108, weightLbs: 137.8, temp: 98.6 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: true,
      verifiedBy: "Sarah Johnson, RN [License #RN-884920]",
      verificationLocation: "Cardiac Stepdown Bay 105-B",
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-806",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 06:15 AM",
      source: "device_home",
      deviceModel: "Masimo MightySat BLE Continuous Pulse Oximeter",
      deviceId: "IOT-SPO2-3315",
      connectionType: "BLE Home Hub Gateway Direct",
      batteryPct: 82,
      metrics: { bp: "122/76", systolic: 122, diastolic: 76, pulse: 80, spo2: 93, glucose: 110, weightLbs: 162.0, temp: 98.4 },
      flaggedAlert: true,
      alertSeverity: "WARNING",
      alertReason: "Morning bronchospasm dip: SpO2 93% on room air",
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-807",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      hospital: "City General Hospital",
      timestamp: "2026-11-26 11:00 AM",
      source: "clinical_facility",
      deviceModel: "Welch Allyn Connex Spot Vital Monitor #WA-8831",
      deviceId: "FAC-VIT-041",
      connectionType: "Hospital Clinical Intranet",
      batteryPct: 100,
      metrics: { bp: "120/74", systolic: 120, diastolic: 74, pulse: 76, spo2: 98, glucose: 104, weightLbs: 161.5, temp: 98.6 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: true,
      verifiedBy: "Dr. Rajesh Mehta, MD & Nurse Sarah Johnson, RN",
      verificationLocation: "Pulmonology Outpatient Suite 3",
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-808",
      patientId: "PT-1007",
      patientName: "Sunita Rao",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 09:10 AM",
      source: "device_home",
      deviceModel: "Omron HEM-9200T Cellular Blood Pressure Monitor",
      deviceId: "IOT-BP-8840",
      connectionType: "Cellular 4G LTE Direct",
      batteryPct: 94,
      metrics: { bp: "144/88", systolic: 144, diastolic: 88, pulse: 72, spo2: 98, glucose: 104, weightLbs: 142.0, temp: 98.3 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-809",
      patientId: "PT-1007",
      patientName: "Sunita Rao",
      hospital: "City General Hospital",
      timestamp: "2026-11-25 03:00 PM",
      source: "clinical_facility",
      deviceModel: "Welch Allyn Connex Spot Vital Monitor #WA-8831",
      deviceId: "FAC-VIT-041",
      connectionType: "Hospital Clinical Intranet",
      batteryPct: 100,
      metrics: { bp: "136/84", systolic: 136, diastolic: 84, pulse: 70, spo2: 99, glucose: 98, weightLbs: 141.6, temp: 98.4 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: true,
      verifiedBy: "Sarah Johnson, RN [License #RN-884920]",
      verificationLocation: "Cardiology Suite 109-A",
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-810",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 07:10 AM",
      source: "device_home",
      deviceModel: "BodyTrace Cellular Smart Scale #BT-SCALE-99",
      deviceId: "IOT-WT-5502",
      connectionType: "Cellular 4G LTE Direct",
      batteryPct: 85,
      metrics: { bp: "138/84", systolic: 138, diastolic: 84, pulse: 78, spo2: 96, glucose: 118, weightLbs: 196.4, temp: 98.4 },
      flaggedAlert: true,
      alertSeverity: "CRITICAL",
      alertReason: "Rapid weight gain +3.4 lbs in 48h indicating suspected fluid retention / congestive drift",
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Under Review"
    },
    {
      id: "RPM-RD-811",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-28 07:05 AM",
      source: "device_home",
      deviceModel: "BodyTrace Cellular Smart Scale #BT-SCALE-99",
      deviceId: "IOT-WT-5502",
      connectionType: "Cellular 4G LTE Direct",
      batteryPct: 87,
      metrics: { bp: "134/82", systolic: 134, diastolic: 82, pulse: 76, spo2: 97, glucose: 114, weightLbs: 193.0, temp: 98.3 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-812",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-24 10:00 AM",
      source: "clinical_facility",
      deviceModel: "Hospital Grade Bariatric Beam Scale & Connex Spot Monitor",
      deviceId: "FAC-WT-012",
      connectionType: "Hospital Clinical Intranet",
      batteryPct: 100,
      metrics: { bp: "130/80", systolic: 130, diastolic: 80, pulse: 72, spo2: 98, glucose: 110, weightLbs: 192.5, temp: 98.6 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: true,
      verifiedBy: "Sarah Johnson, RN [License #RN-884920]",
      verificationLocation: "Rehab Outpatient Suite 1",
      reviewStatus: "Reviewed"
    },
    {
      id: "RPM-RD-813",
      patientId: "PT-1010",
      patientName: "Kavita Reddy",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 08:00 AM",
      source: "device_home",
      deviceModel: "Dexcom G7 Continuous Glucose Sensor Direct Feed",
      deviceId: "IOT-CGM-9104",
      connectionType: "BLE Gateway Sync Direct",
      batteryPct: 92,
      metrics: { bp: "126/78", systolic: 126, diastolic: 78, pulse: 78, spo2: 98, glucose: 218, weightLbs: 148.0, temp: 98.5 },
      flaggedAlert: true,
      alertSeverity: "WARNING",
      alertReason: "Postprandial glycemic spike 218 mg/dL (Target < 180 mg/dL)",
      clinicallyVerified: false,
      verifiedBy: null,
      verificationLocation: null,
      reviewStatus: "Under Review"
    },
    {
      id: "RPM-RD-814",
      patientId: "PT-1010",
      patientName: "Kavita Reddy",
      hospital: "City General Hospital",
      timestamp: "2026-11-26 09:30 AM",
      source: "clinical_facility",
      deviceModel: "Hospital Roche Accu-Chek Inform II Calibrated Point-of-Care",
      deviceId: "FAC-GLUC-08",
      connectionType: "Hospital Clinical Intranet",
      batteryPct: 100,
      metrics: { bp: "122/76", systolic: 122, diastolic: 76, pulse: 74, spo2: 98, glucose: 132, weightLbs: 147.4, temp: 98.6 },
      flaggedAlert: false,
      alertSeverity: null,
      alertReason: null,
      clinicallyVerified: true,
      verifiedBy: "Dr. Anita Roy, MD & Sarah Johnson, RN",
      verificationLocation: "Endocrine Clinic Exam Room 2",
      reviewStatus: "Reviewed"
    }
  ],

  // Dedicated Active & Historical RPM Threshold Alerts
  rpmAlerts: [
    {
      id: "RPM-ALT-901",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 07:45 AM",
      severity: "CRITICAL",
      source: "device_home",
      deviceModel: "Masimo MightySat BLE Pulse Oximeter",
      deviceId: "IOT-SPO2-3310",
      breachType: "Desaturation & Tachycardia",
      readingValue: "SpO2 91% on room air, Pulse 112 bpm",
      threshold: "SpO2 < 92% or Pulse > 110 bpm",
      status: "Active",
      escalatedTo: null,
      escalationNotes: null,
      clearedBy: null,
      clearedAt: null,
      clearingRationale: null
    },
    {
      id: "RPM-ALT-902",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 07:10 AM",
      severity: "CRITICAL",
      source: "device_home",
      deviceModel: "BodyTrace Cellular Smart Scale #BT-SCALE-99",
      deviceId: "IOT-WT-5502",
      breachType: "Rapid Weight Gain (+3.4 lbs / 48h)",
      readingValue: "196.4 lbs (Baseline 193.0 lbs)",
      threshold: "Weight gain > 3.0 lbs in 48 hours",
      status: "Active",
      escalatedTo: null,
      escalationNotes: null,
      clearedBy: null,
      clearedAt: null,
      clearingRationale: null
    },
    {
      id: "RPM-ALT-903",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 08:30 AM",
      severity: "WARNING",
      source: "device_home",
      deviceModel: "Omron HEM-9200T Cellular Cuff",
      deviceId: "IOT-BP-8812",
      breachType: "Systolic Hypertensive Drift",
      readingValue: "158/96 mmHg (Pulse 88 bpm)",
      threshold: "Systolic > 150 mmHg or Diastolic > 95 mmHg",
      status: "Active",
      escalatedTo: null,
      escalationNotes: null,
      clearedBy: null,
      clearedAt: null,
      clearingRationale: null
    },
    {
      id: "RPM-ALT-904",
      patientId: "PT-1010",
      patientName: "Kavita Reddy",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 08:00 AM",
      severity: "WARNING",
      source: "device_home",
      deviceModel: "Dexcom G7 Continuous Glucose Sensor",
      deviceId: "IOT-CGM-9104",
      breachType: "Postprandial Glycemic Elevation",
      readingValue: "218 mg/dL (Continuous Drift Upward)",
      threshold: "Blood Glucose > 180 mg/dL postprandial",
      status: "Active",
      escalatedTo: null,
      escalationNotes: null,
      clearedBy: null,
      clearedAt: null,
      clearingRationale: null
    },
    {
      id: "RPM-ALT-905",
      patientId: "PT-1005",
      patientName: "Suresh Raina",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 06:15 AM",
      severity: "ADVISORY",
      source: "device_home",
      deviceModel: "Masimo MightySat BLE Pulse Oximeter",
      deviceId: "IOT-SPO2-3315",
      breachType: "Mild Morning SpO2 Dip",
      readingValue: "SpO2 93% (Baseline 97-98%)",
      threshold: "SpO2 < 94%",
      status: "Cleared",
      escalatedTo: null,
      escalationNotes: null,
      clearedBy: "Sarah Johnson, RN",
      clearedAt: "2026-11-30 06:45 AM",
      clearingRationale: "Patient confirmed morning bronchodilator nebulization completed; repeat SpO2 reading 97% on room air."
    }
  ],

  // Clinical Remote Outreach and Tele-Monitoring Notes
  rpmNotes: [
    {
      id: "RPM-NOTE-401",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      hospital: "City General Hospital",
      timestamp: "2026-11-29 03:30 PM",
      author: "Sarah Johnson, RN",
      encounterType: "Telephone Outreach Check-in",
      subjective: "Patient reports mild tension headache since morning, denies chest tightness, visual changes, or orthopnea. Reports taking morning Amlodipine 5mg with breakfast.",
      objective: "Cellular cuff transmitted 158/96 mmHg at 08:30 AM. 7-day average systolic BP is 149 mmHg, showing an upward drift from in-facility baseline of 134 mmHg.",
      assessment: "Symptomatic upward systolic drift in home environment. Suspected dietary sodium non-adherence or medication dose plateau.",
      plan: "Educated patient on seated rest positioning for BP checks. Advised sodium restriction < 2g/day. Scheduled repeat reading at 06:00 PM. If systolic remains > 155 mmHg, escalate to Dr. Rajesh Mehta for dose titration.",
      followUp: "Tomorrow morning 09:00 AM telephone check-in"
    },
    {
      id: "RPM-NOTE-402",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 08:00 AM",
      author: "Sarah Johnson, RN",
      encounterType: "Telemetry Drift & Threshold Assessment",
      subjective: "Patient answered outreach call; reports feeling mildly fatigued upon waking. Denies acute chest pain, syncope, or palpitation paroxysms.",
      objective: "Masimo BLE oximeter alarmed SpO2 91% with pulse 112 bpm during early morning sleep cycle. Sensor signal index was 92% (valid signal).",
      assessment: "Nocturnal desaturation episode post-MI with sinus tachycardia. Requires cardiology review to rule out subclinical pulmonary congestion or nocturnal hypopnea.",
      plan: "Instructed patient to keep oximeter on while seated upright. Escalate alert to Dr. Sneha Shah. Inquire about sleeping head elevation.",
      followUp: "Cardiology consult today at 11:30 AM"
    },
    {
      id: "RPM-NOTE-403",
      patientId: "PT-1008",
      patientName: "Mehul Patel",
      hospital: "City General Hospital",
      timestamp: "2026-11-30 07:30 AM",
      author: "Sarah Johnson, RN",
      encounterType: "Symptom Inquiry & Medication Adherence",
      subjective: "Caregiver contacted via telephone. Confirms patient has bilateral +1 pedal edema around ankles. Denies dyspnea at rest, but reports mild shortness of breath when walking to restroom.",
      objective: "Cellular scale shows weight jump of 3.4 lbs in 48 hours (from 193.0 lbs to 196.4 lbs).",
      assessment: "Rapid weight gain indicative of acute fluid retention / early congestive exacerbation.",
      plan: "Alert escalated to Dr. Rajesh Mehta for temporary Torsemide / Furosemide diuretic titration. Instructed caregiver to hold added salt and record fluid intake.",
      followUp: "Urgent MD clinic review or same-day tele-visit"
    }
  ],

  settings: {
    displayName: "Sarah Johnson",
    preferredLanguage: "English (US)",
    timeFormat: "12-hour",
    dateFormat: "MM/DD/YYYY",
    defaultLandingPage: "dashboard",
    displayDensity: "Comfortable",
    defaultPatientListView: "all",
    notifTaskAssigned: true,
    notifMedDue: true,
    notifVitalsDue: true,
    notifCriticalAlerts: true,
    notifDoctorOrders: true,
    notifLabResults: true,
    notifAppointmentUpdates: true,
    notifShiftReminders: true,
    notifCarePlanFollowups: true,
    notifSecureMessages: true,
    notifPushAlerts: true,
    notifEmailDigest: true,
    activeFacility: "City General Hospital",
    defaultDepartment: "General Medicine & Ward 2",
    autoRefreshQueue: true,
    queueRefreshInterval: "60",
    soundAlerts: true,
    showCriticalPopups: true,
    compactTableMode: false,
    sessionTimeout: "30",
    privacyMode: false,
    hideSensitivePatientInfo: false,
    twoFactorAuth: true,
    passwordLastChanged: "2 weeks ago (Verified Secure)"
  }
};

// Data Store Accessor with LocalStorage Persistence
const DataStore = {
  KEY: "medora_nurse_portal_data_v5",

  get() {
    try {
      const stored = localStorage.getItem(this.KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && Array.isArray(parsed.patients) && parsed.patients.length >= 15 && Array.isArray(parsed.doctorOrders) && parsed.doctorOrders.length >= 12 && Array.isArray(parsed.conversations) && parsed.conversations.length >= 10) {
          if (!Array.isArray(parsed.alertHistory) || parsed.alertHistory.length === 0) {
            parsed.alertHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.alertHistory));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.labOrders) || parsed.labOrders.length === 0) {
            parsed.labOrders = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.labOrders));
            this.save(parsed);
          }
          if (!parsed.labStaffProfile) {
            parsed.labStaffProfile = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.labStaffProfile));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.wardInfo) || parsed.wardInfo.length === 0) {
            parsed.wardInfo = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.wardInfo));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.discharges) || parsed.discharges.length === 0) {
            parsed.discharges = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.discharges));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.telemedSessions) || parsed.telemedSessions.length === 0) {
            parsed.telemedSessions = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.telemedSessions));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.referrals) || parsed.referrals.length === 0) {
            parsed.referrals = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.referrals));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.conversations) || parsed.conversations.length < 10) {
            parsed.conversations = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.conversations));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.notifications) || parsed.notifications.length < 13) {
            parsed.notifications = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.notifications));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.escalationPolicies) || parsed.escalationPolicies.length === 0) {
            parsed.escalationPolicies = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.escalationPolicies));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.appointments) || parsed.appointments.length === 0) {
            parsed.appointments = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.appointments));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.consentRecords) || parsed.consentRecords.length === 0) {
            parsed.consentRecords = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.consentRecords));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.consentDirectives) || parsed.consentDirectives.length === 0) {
            parsed.consentDirectives = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.consentDirectives));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.consentRequests) || parsed.consentRequests.length === 0) {
            parsed.consentRequests = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.consentRequests));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.consentHistory) || parsed.consentHistory.length === 0) {
            parsed.consentHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.consentHistory));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.documents) || parsed.documents.length < 8) {
            parsed.documents = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.documents));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.dutyRoster) || parsed.dutyRoster.length === 0) {
            parsed.dutyRoster = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.dutyRoster));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.shiftSchedule) || parsed.shiftSchedule.length === 0) {
            parsed.shiftSchedule = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.shiftSchedule));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.shiftHandovers) || parsed.shiftHandovers.length === 0) {
            parsed.shiftHandovers = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.shiftHandovers));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.patientEducation) || parsed.patientEducation.length === 0) {
            parsed.patientEducation = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.patientEducation));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.criticalAlerts) || parsed.criticalAlerts.length < 5) {
            parsed.criticalAlerts = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.criticalAlerts));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.alertHistory) || parsed.alertHistory.length < 5) {
            parsed.alertHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.alertHistory));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.auditLogs) || parsed.auditLogs.length < 10) {
            parsed.auditLogs = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.auditLogs));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.taskAuditHistory) || parsed.taskAuditHistory.length === 0) {
            parsed.taskAuditHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.taskAuditHistory));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.medicationAuditHistory) || parsed.medicationAuditHistory.length === 0) {
            parsed.medicationAuditHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.medicationAuditHistory));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.vitalAuditHistory) || parsed.vitalAuditHistory.length === 0) {
            parsed.vitalAuditHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.vitalAuditHistory));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.loginHistory) || parsed.loginHistory.length === 0) {
            parsed.loginHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.loginHistory));
            this.save(parsed);
          }
                    if (!Array.isArray(parsed.rpmReadings) || parsed.rpmReadings.length === 0) {
            parsed.rpmReadings = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.rpmReadings));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.rpmAlerts) || parsed.rpmAlerts.length === 0) {
            parsed.rpmAlerts = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.rpmAlerts));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.rpmNotes) || parsed.rpmNotes.length === 0) {
            parsed.rpmNotes = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.rpmNotes));
            this.save(parsed);
          }
          if (!Array.isArray(parsed.carePrograms) || parsed.carePrograms.length === 0) {
            parsed.carePrograms = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.carePrograms));
            this.save(parsed);
          }
          return this._normalizeSingleHospital(parsed);
        }
      }
    } catch (e) {
      console.warn("Failed to load stored clinical data; falling back to defaults.", e);
    }
    // Seed and persist default dataset
    const seeded = this._normalizeSingleHospital(JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA)));
    this.save(seeded);
    return seeded;
  },

  _normalizeSingleHospital(obj) {
    if (!obj || typeof obj !== "object") return obj;
    const legacy = new Set(["City General Hospital", "Medora Medical Center", "City General Hospital Main Campus"]);
    const target = this.getActiveHospital();
    const walk = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          if (typeof node[i] === "string" && legacy.has(node[i])) node[i] = target;
          else if (node[i] && typeof node[i] === "object") walk(node[i]);
        }
      } else if (node && typeof node === "object") {
        for (const k of Object.keys(node)) {
          if (typeof node[k] === "string" && (k === "hospital" || k === "name" || k === "activeFacility" || k === "facility") && legacy.has(node[k])) {
            node[k] = target;
          } else if (node[k] && typeof node[k] === "object") {
            walk(node[k]);
          }
        }
      }
    };
    walk(obj);
    return obj;
  },

  save(data) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to write to localStorage:", e);
    }
  },

  getActiveHospital() {
    const saved = localStorage.getItem("medora_active_hospital");
    if (saved && saved !== "City General Hospital" && saved !== "Medora Medical Center") return saved;
    return "Medora Hospital";
  },

  getCurrentHospital() {
    return this.getActiveHospital();
  },

  getAppointments() {
    return this.getFilteredAppointments();
  },

  setActiveHospital(hospName) {
    localStorage.setItem("medora_active_hospital", hospName);
  },

  getFilteredPatients() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return data.patients.filter(p => p.hospital === activeHosp);
  },

  getFilteredTasks() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return data.tasks.filter(t => t.hospital === activeHosp);
  },

  getFilteredMedications() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return data.medications.filter(m => m.hospital === activeHosp);
  },

  getFilteredCriticalAlerts() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return data.criticalAlerts.filter(a => a.hospital === activeHosp);
  },

  getFilteredAlertHistory() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const history = data.alertHistory || DEFAULT_PORTAL_DATA.alertHistory;
    return history.filter(h => h.hospital === activeHosp);
  },

  addAlertHistory(record) {
    const data = this.get();
    if (!data.alertHistory) {
      data.alertHistory = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.alertHistory));
    }
    data.alertHistory.unshift(record);
    this.save(data);
  },

  addCriticalAlert(alert) {
    const data = this.get();
    if (!data.criticalAlerts) {
      data.criticalAlerts = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.criticalAlerts || []));
    }
    data.criticalAlerts.unshift(alert);
    this.save(data);
  },

  getFilteredCarePlans() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return data.carePlans.filter(c => c.hospital === activeHosp);
  },

  getFilteredDoctorOrders() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const orders = (data.doctorOrders && data.doctorOrders.length > 0) ? data.doctorOrders : (DEFAULT_PORTAL_DATA.doctorOrders || []);
    return orders.filter(o => o.hospital === activeHosp);
  },

          getFilteredReferrals() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const refs = (data.referrals && data.referrals.length > 0) ? data.referrals : (DEFAULT_PORTAL_DATA.referrals || []);
    return refs.filter(r => r.hospital === activeHosp);
  },

  getFilteredTelemedSessions() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const sessions = (data.telemedSessions && data.telemedSessions.length > 0) ? data.telemedSessions : (DEFAULT_PORTAL_DATA.telemedSessions || []);
    return sessions.filter(s => s.hospital === activeHosp);
  },

  getFilteredDischarges() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const discs = (data.discharges && data.discharges.length > 0) ? data.discharges : (DEFAULT_PORTAL_DATA.discharges || []);
    return discs.filter(d => d.hospital === activeHosp);
  },

  getFilteredWardInfo() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const wards = (data.wardInfo && data.wardInfo.length > 0) ? data.wardInfo : (DEFAULT_PORTAL_DATA.wardInfo || []);
    return wards.filter(w => w.hospital === activeHosp);
  },

  getFilteredLabOrders() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    const orders = (data.labOrders && data.labOrders.length > 0) ? data.labOrders : (DEFAULT_PORTAL_DATA.labOrders || []);
    return orders.filter(l => l.hospital === activeHosp);
  },

  getLabStaffProfile() {
    const data = this.get();
    return data.labStaffProfile || DEFAULT_PORTAL_DATA.labStaffProfile;
  },

  saveLabStaffProfile(profile) {
    const data = this.get();
    data.labStaffProfile = profile;
    this.save(data);
  },

  getFilteredAppointments() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.appointments || []).filter(a => a.hospital === activeHosp);
  },

  getConversations() {
    const data = this.get();
    return data.conversations || DEFAULT_PORTAL_DATA.conversations;
  },

  saveConversations(conversations) {
    const data = this.get();
    data.conversations = conversations;
    this.save(data);
  },

  getFilteredNotifications() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.notifications || []).filter(n => n.hospital === activeHosp);
  },

  getEscalationPolicies() {
    const data = this.get();
    return data.escalationPolicies || DEFAULT_PORTAL_DATA.escalationPolicies || [];
  },

  getFilteredConsentRecords() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.consentRecords || DEFAULT_PORTAL_DATA.consentRecords).filter(r => !r.hospital || r.hospital === activeHosp);
  },

  upsertConsentRecord(record) {
    const data = this.get();
    if (!Array.isArray(data.consentRecords)) {
      data.consentRecords = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.consentRecords));
    }
    const idx = data.consentRecords.findIndex(r => r.id === record.id);
    if (idx >= 0) {
      data.consentRecords[idx] = Object.assign({}, data.consentRecords[idx], record);
    } else {
      data.consentRecords.unshift(record);
    }
    this.save(data);
    return record;
  },

  getFilteredConsentDirectives() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.consentDirectives || []).filter(d => d.hospital === activeHosp);
  },

  getFilteredConsentRequests() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.consentRequests || []).filter(r => r.hospital === activeHosp);
  },

  getFilteredConsentHistory() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.consentHistory || []).filter(h => h.hospital === activeHosp);
  },

  getFilteredDocuments() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.documents || []).filter(d => !d.hospital || d.hospital === activeHosp);
  },

  getFilteredDutyRoster() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.dutyRoster || []).filter(r => !r.hospital || r.hospital === activeHosp);
  },

  getFilteredShiftSchedule() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.shiftSchedule || []).filter(s => !s.hospital || s.hospital === activeHosp);
  },

  getFilteredShiftHandovers() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.shiftHandovers || []).filter(h => !h.hospital || h.hospital === activeHosp);
  },

  getFilteredPatientEducation() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.patientEducation || []).filter(e => !e.hospital || e.hospital === activeHosp);
  },

  getFilteredAuditLogs() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.auditLogs || DEFAULT_PORTAL_DATA.auditLogs).filter(l => !l.hospital || l.hospital === activeHosp);
  },

  getFilteredTaskAuditHistory() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.taskAuditHistory || DEFAULT_PORTAL_DATA.taskAuditHistory).filter(t => !t.hospital || t.hospital === activeHosp);
  },

  getFilteredMedicationAuditHistory() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.medicationAuditHistory || DEFAULT_PORTAL_DATA.medicationAuditHistory).filter(m => !m.hospital || m.hospital === activeHosp);
  },

  getFilteredVitalAuditHistory() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.vitalAuditHistory || DEFAULT_PORTAL_DATA.vitalAuditHistory).filter(v => !v.hospital || v.hospital === activeHosp);
  },

  getFilteredLoginHistory() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.loginHistory || DEFAULT_PORTAL_DATA.loginHistory).filter(l => !l.hospital || l.hospital === activeHosp);
  },

  getFilteredCarePrograms() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.carePrograms || DEFAULT_PORTAL_DATA.carePrograms).filter(p => !p.hospital || p.hospital === activeHosp);
  },

  getCareProgramById(programId) {
    const data = this.get();
    const programs = data.carePrograms || DEFAULT_PORTAL_DATA.carePrograms;
    return programs.find(p => p.id === programId);
  },

  updateCareProgramPatientProgress(programId, patientId, progress, phase, adherence = null) {
    const data = this.get();
    const program = (data.carePrograms || []).find(p => p.id === programId);
    if (!program) return false;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return false;

    if (progress !== undefined && progress !== null) pt.progress = parseInt(progress, 10);
    if (phase) pt.currentPhase = phase;
    if (adherence) pt.adherenceScore = adherence;
    pt.lastReviewDate = new Date().toISOString().split("T")[0];
    this.save(data);
    return true;
  },

  toggleCareProgramTask(programId, patientId, taskId) {
    const data = this.get();
    const program = (data.carePrograms || []).find(p => p.id === programId);
    if (!program) return false;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return false;
    const task = (pt.tasks || []).find(t => t.id === taskId);
    if (!task) return false;

    task.completed = !task.completed;
    if (task.completed) {
      task.completedAt = new Date().toISOString().split("T")[0];
      task.completedBy = "Sarah Johnson, RN";
    } else {
      task.completedAt = null;
      task.completedBy = null;
    }

    // Auto-calculate progress percentage
    const completedCount = pt.tasks.filter(t => t.completed).length;
    pt.progress = Math.round((completedCount / pt.tasks.length) * 100);
    pt.lastReviewDate = new Date().toISOString().split("T")[0];
    this.save(data);
    return true;
  },

  addCareProgramNote(programId, patientId, category, text) {
    const data = this.get();
    const program = (data.carePrograms || []).find(p => p.id === programId);
    if (!program) return false;
    const pt = (program.patients || []).find(p => p.patientId === patientId);
    if (!pt) return false;
    if (!pt.notes) pt.notes = [];

    const newNote = {
      id: "PNT-" + Date.now().toString().slice(-4),
      author: "Sarah Johnson, RN",
      date: new Date().toISOString().split("T")[0],
      category: category || "Clinical Note",
      text: text
    };
    pt.notes.unshift(newNote);
    pt.lastReviewDate = new Date().toISOString().split("T")[0];
    this.save(data);
    return true;
  },

  getSettings() {
    const data = this.get();
    return data.settings || DEFAULT_PORTAL_DATA.settings;
  },

  saveSettings(newSettings) {
    const data = this.get();
    data.settings = Object.assign({}, data.settings, newSettings);
    if (newSettings.displayName) {
      if (!data.nurseProfile) data.nurseProfile = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA.nurseProfile));
      data.nurseProfile.name = newSettings.displayName;
    }
    this.save(data);
  },


  getFilteredRPMReadings() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.rpmReadings || DEFAULT_PORTAL_DATA.rpmReadings).filter(r => !r.hospital || r.hospital === activeHosp);
  },

  getFilteredRPMAlerts() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.rpmAlerts || DEFAULT_PORTAL_DATA.rpmAlerts).filter(a => !a.hospital || a.hospital === activeHosp);
  },

  getFilteredRPMNotes() {
    const data = this.get();
    const activeHosp = this.getActiveHospital();
    return (data.rpmNotes || DEFAULT_PORTAL_DATA.rpmNotes).filter(n => !n.hospital || n.hospital === activeHosp);
  },

  clearRPMAlert(alertId, rationale, nurseName = "Sarah Johnson, RN") {
    const data = this.get();
    const alerts = data.rpmAlerts || [];
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return false;

    alert.status = "Cleared";
    alert.clearedBy = nurseName;
    alert.clearedAt = new Date().toLocaleString([], { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    alert.clearingRationale = rationale || "Clinical outreach completed and repeat observations normalized.";
    this.save(data);
    this.logActivity("RPM Alert Cleared", `Cleared ${alert.breachType} for ${alert.patientName}. Rationale: ${alert.clearingRationale}`, "clinical");
    return true;
  },

  escalateRPMAlert(alertId, doctor, notes, priority = "Urgent", nurseName = "Sarah Johnson, RN") {
    const data = this.get();
    const alerts = data.rpmAlerts || [];
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return false;

    alert.status = "Escalated";
    alert.escalatedTo = doctor || "Dr. Rajesh Mehta, MD";
    alert.escalationNotes = notes || "Threshold breach requiring immediate physician intervention.";
    alert.escalationPriority = priority;
    alert.escalatedAt = new Date().toLocaleString([], { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    this.save(data);
    this.logActivity("RPM Alert Escalated", `Escalated ${alert.breachType} for ${alert.patientName} to ${alert.escalatedTo}. Priority: ${priority}`, "emergency");
    return true;
  },

  addRPMNote(patientId, noteObj) {
    const data = this.get();
    if (!data.rpmNotes) data.rpmNotes = [];
    const pt = (data.patients || []).find(p => p.id === patientId);
    const newNote = {
      id: "RPM-NOTE-" + Date.now().toString().slice(-4),
      patientId: patientId,
      patientName: pt ? pt.name : "Patient",
      hospital: this.getActiveHospital(),
      timestamp: new Date().toLocaleString([], { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
      author: noteObj.author || "Sarah Johnson, RN",
      encounterType: noteObj.encounterType || "Telephone Outreach Check-in",
      subjective: noteObj.subjective || "No subjective symptoms reported.",
      objective: noteObj.objective || "Telemetry readings reviewed.",
      assessment: noteObj.assessment || "Clinical assessment completed.",
      plan: noteObj.plan || "Continue scheduled remote monitoring.",
      followUp: noteObj.followUp || "Routine monitoring as scheduled"
    };
    data.rpmNotes.unshift(newNote);
    this.save(data);
    this.logActivity("RPM Encounter Note", `Recorded ${newNote.encounterType} note for ${newNote.patientName}`, "clinical");
    return newNote;
  },

  getPatientRPMTrends(patientId) {
    const data = this.get();
    const allReadings = (data.rpmReadings || DEFAULT_PORTAL_DATA.rpmReadings).filter(r => r.patientId === patientId);
    const homeReadings = allReadings.filter(r => r.source === "device_home");
    const facilityReadings = allReadings.filter(r => r.source === "clinical_facility");
    const pt = (data.patients || []).find(p => p.id === patientId);

    // Calculate systolic average
    const homeSystolics = homeReadings.map(r => r.metrics.systolic).filter(v => v);
    const avgHomeSystolic = homeSystolics.length ? Math.round(homeSystolics.reduce((a, b) => a + b, 0) / homeSystolics.length) : null;

    const facilitySystolics = facilityReadings.map(r => r.metrics.systolic).filter(v => v);
    const baselineSystolic = facilitySystolics.length ? Math.round(facilitySystolics.reduce((a, b) => a + b, 0) / facilitySystolics.length) : (pt && pt.lastVitals ? parseInt(pt.lastVitals.bp) : 130);

    const systolicDrift = (avgHomeSystolic !== null && baselineSystolic !== null) ? (avgHomeSystolic - baselineSystolic) : 0;

    return {
      patient: pt,
      allReadings,
      homeReadings,
      facilityReadings,
      avgHomeSystolic,
      baselineSystolic,
      systolicDrift,
      driftStatus: systolicDrift > 10 ? "Significant Upward Drift" : (systolicDrift < -10 ? "Downward Drift" : "Stable / Controlled")
    };
  },

    logActivity(title, desc, type = "clinical") {
    const data = this.get();
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newAct = {
      id: "ACT-" + Date.now().toString().slice(-4),
      hospital: this.getActiveHospital(),
      title,
      desc,
      time: timeStr,
      type,
      user: data.nurseProfile ? data.nurseProfile.name + ", RN" : "Sarah Johnson, RN"
    };
    if (!data.activities) data.activities = [];
    data.activities.unshift(newAct);
    if (data.activities.length > 30) data.activities = data.activities.slice(0, 30);
    this.save(data);
  }
};

window.DataStore = DataStore;
