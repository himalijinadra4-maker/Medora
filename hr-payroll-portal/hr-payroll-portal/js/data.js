/**
 * DATA.JS — Shared DataStore for Medora HR & Payroll Administrator Portal
 * Namespace: medora_hr_payroll_datastore_v1 (isolated from Laboratory & Nurse Portals)
 * All data is fictional Ghanaian healthcare demonstration data.
 */

const DataStore = {
  STORAGE_KEY: "medora_hr_payroll_datastore_v2",
  ACTIVE_FACILITY_KEY: "medora_hr_active_facility",
  TODAY: "2026-12-03",
  _cache: null,

  getInitialSeed() {
    return {
      version: 1,
      facilities: [
        { id: "FAC-ACC-01", name: "Korle Bu Medora Clinic", region: "Greater Accra", code: "KBMC" }
      ],
      departments: [
        "Pharmacy",
        "General Medicine",
        "Nursing",
        "Laboratory",
        "Pediatrics",
        "Administration & HR"
      ],
      adminAccounts: [
        {
          id: "HR-1001",
          linkedStaffId: "EMP-HR-001",
          username: "abena.mensah",
          email: "abena.mensah@medora-hr.demo",
          name: "Abena Mensah",
          role: "HR & Payroll Administrator",
          roleShort: "HR Admin",
          department: "Human Resources & Payroll",
          facility: "Korle Bu Medora Clinic",
          demoPass: "MedoraHR@2026",
          mfaRequired: true,
          demoOtp: "482910",
          canViewCompensation: true,
          canViewDocuments: true,
          canViewConfidentialDocs: true,
          canRegisterProfessionalIdentity: true,
          canViewFullBankDetails: true,
          canExportPaymentInstructions: true,
          canApprovePayroll: true,
          canApproveRecruitment: true,
          canFinalizePayroll: true
        },
        {
          id: "HR-1002",
          linkedStaffId: "EMP-HR-002",
          username: "kwame.boateng",
          email: "kwame.boateng@medora-hr.demo",
          name: "Kwame Boateng",
          role: "Payroll Officer",
          roleShort: "Payroll Officer",
          department: "Human Resources & Payroll",
          facility: "Korle Bu Medora Clinic",
          demoPass: "Payroll@2026",
          mfaRequired: false,
          demoOtp: "319044",
          canViewCompensation: true,
          canViewDocuments: true,
          canViewConfidentialDocs: true,
          canRegisterProfessionalIdentity: false,
          canViewFullBankDetails: true,
          canExportPaymentInstructions: true,
          canApprovePayroll: false,
          canApproveRecruitment: false,
          canFinalizePayroll: false
        },
        {
          id: "HR-1003",
          linkedStaffId: "EMP-HR-001",
          username: "efua.hr",
          email: "efua.exec@medora-hr.demo",
          name: "Efua Mensah-Bonsu",
          role: "HR Executive",
          roleShort: "HR Exec",
          department: "Human Resources & Payroll",
          facility: "Korle Bu Medora Clinic",
          demoPass: "Exec@2026",
          mfaRequired: false,
          demoOtp: "112233",
          canViewCompensation: false,
          canViewDocuments: true,
          canViewConfidentialDocs: false,
          canRegisterProfessionalIdentity: false,
          canViewFullBankDetails: false,
          canExportPaymentInstructions: false,
          canApprovePayroll: false,
          canApproveRecruitment: true,
          canFinalizePayroll: false
        },
        {
          id: "HR-1004",
          linkedStaffId: "EMP-HR-001",
          username: "kofi.approver",
          email: "kofi.approver@medora-hr.demo",
          name: "Kofi Asante",
          role: "Payroll Approver",
          roleShort: "Payroll Approver",
          department: "Finance & Payroll",
          facility: "Korle Bu Medora Clinic",
          demoPass: "Approve@2026",
          mfaRequired: true,
          demoOtp: "554433",
          canViewCompensation: true,
          canViewDocuments: false,
          canViewConfidentialDocs: false,
          canRegisterProfessionalIdentity: false,
          canViewFullBankDetails: true,
          canExportPaymentInstructions: true,
          canApprovePayroll: true,
          canApproveRecruitment: false,
          canFinalizePayroll: true
        },
        {
          id: "MGR-1001",
          linkedStaffId: "EMP-002",
          username: "akosua.mgr",
          email: "akosua.mgr@medora-hr.demo",
          name: "Pharm. Akosua Boateng",
          role: "Department Manager",
          roleShort: "Dept Manager",
          department: "Pharmacy",
          facility: "Korle Bu Medora Clinic",
          demoPass: "Manager@2026",
          mfaRequired: false,
          demoOtp: "778899",
          canViewCompensation: false,
          canViewDocuments: true,
          canViewConfidentialDocs: false,
          canRegisterProfessionalIdentity: false,
          canViewFullBankDetails: false,
          canExportPaymentInstructions: false,
          canApprovePayroll: false,
          canApproveRecruitment: true,
          canFinalizePayroll: false
        },
        {
          id: "DIR-1001",
          linkedStaffId: "EMP-001",
          username: "samuel.director",
          email: "samuel.osei@medora-hr.demo",
          name: "Dr. Samuel Osei",
          role: "Medical Director",
          roleShort: "Med Director",
          department: "General Medicine",
          facility: "Korle Bu Medora Clinic",
          demoPass: "Director@2026",
          mfaRequired: true,
          demoOtp: "990011",
          canViewCompensation: true,
          canViewDocuments: true,
          canViewConfidentialDocs: true,
          canRegisterProfessionalIdentity: true,
          canViewFullBankDetails: false,
          canExportPaymentInstructions: false,
          canApprovePayroll: true,
          canApproveRecruitment: true,
          canFinalizePayroll: false
        },
        {
          id: "EMP-USER-1",
          linkedStaffId: "EMP-001",
          username: "kofi.emp",
          email: "kofi.owusu@medora.demo",
          name: "Dr. Kofi Owusu-Ansah",
          role: "Employee",
          roleShort: "Employee",
          department: "General Medicine",
          facility: "Korle Bu Medora Clinic",
          demoPass: "Emp@2026",
          mfaRequired: false,
          demoOtp: "223344",
          canAccessESSOnly: true,
          canViewCompensation: false,
          canViewDocuments: true,
          canViewConfidentialDocs: false,
          canRegisterProfessionalIdentity: false,
          canViewFullBankDetails: false,
          canExportPaymentInstructions: false,
          canApprovePayroll: false,
          canApproveRecruitment: false,
          canFinalizePayroll: false
        }
      ],
      // Simulated shared Medora Professional Identities (cross-portal registry simulation)
      professionalIdentities: [
        { mpiId: "MPI-GH-1001", fullName: "Dr. Kofi Owusu-Ansah", primaryCouncil: "Medical and Dental Council (Ghana)", profession: "Medical Officer", email: "kofi.owusu@medora.demo", phone: "+233 24 410 2201" },
        { mpiId: "MPI-GH-1002", fullName: "Pharm. Akosua Boateng", primaryCouncil: "Pharmacy Council of Ghana", profession: "Clinical Pharmacist", email: "akosua.boateng@medora.demo", phone: "+233 24 512 8830" },
        { mpiId: "MPI-GH-1003", fullName: "Nurse Ama Darko", primaryCouncil: "Nursing and Midwifery Council (Ghana)", profession: "Senior Staff Nurse", email: "ama.darko@medora.demo", phone: "+233 20 882 1190" },
        { mpiId: "MPI-GH-1004", fullName: "Yaw Agyeman", primaryCouncil: "Allied Health Professions Council", profession: "Medical Laboratory Scientist", email: "yaw.agyeman@medora.demo", phone: "+233 55 301 4412" },
        { mpiId: "MPI-GH-1005", fullName: "Dr. Efua Sarpong", primaryCouncil: "Medical and Dental Council (Ghana)", profession: "Consultant Pediatrician", email: "efua.sarpong@medora.demo", phone: "+233 24 770 9123" },
        { mpiId: "MPI-GH-1006", fullName: "Pharm. Kwabena Nkrumah", primaryCouncil: "Pharmacy Council of Ghana", profession: "Locum Pharmacist", email: "kwabena.nkrumah@medora.demo", phone: "+233 26 902 3311" },
        { mpiId: "MPI-GH-1007", fullName: "Nurse Adwoa Frimpong", primaryCouncil: "Nursing and Midwifery Council (Ghana)", profession: "Midwife", email: "adwoa.frimpong@medora.demo", phone: "+233 24 334 7788" },
        { mpiId: "MPI-GH-1008", fullName: "Kojo Mensah-Bonsu", primaryCouncil: "Allied Health Professions Council", profession: "Pharmacy Technician", email: "kojo.bonsu@medora.demo", phone: "+233 50 119 4400" },
        // Unlinked identities available for Add Staff workflow
        { mpiId: "MPI-GH-1009", fullName: "Dr. Nana Ama Tetteh", primaryCouncil: "Medical and Dental Council (Ghana)", profession: "General Practitioner", email: "nana.tetteh@medora.demo", phone: "+233 24 881 0045" },
        { mpiId: "MPI-GH-1010", fullName: "Pharm. Selorm Dzidzienyo", primaryCouncil: "Pharmacy Council of Ghana", profession: "Dispensing Pharmacist", email: "selorm.d@medora.demo", phone: "+233 20 441 9920" },
        { mpiId: "MPI-GH-HR1", fullName: "Abena Mensah", primaryCouncil: "Institute of Human Resource Management Practitioners (Ghana)", profession: "HR & Payroll Administrator", email: "abena.mensah@medora-hr.demo", phone: "+233 24 610 1001" },
        { mpiId: "MPI-GH-HR2", fullName: "Kwame Boateng", primaryCouncil: "Institute of Human Resource Management Practitioners (Ghana)", profession: "Payroll & Compliance Officer", email: "kwame.boateng@medora-hr.demo", phone: "+233 24 610 1002" }
      ],
      // Simulated shared documents already attached to Medora Professional Identities
      identityDocuments: [
        {
          id: "IDOC-1009-1",
          mpiId: "MPI-GH-1009",
          docTypeKey: "national_id",
          category: "Personal Identity",
          title: "Ghana Card (Simulated MPI Record)",
          fileName: "MPI1009_GhanaCard.txt",
          mimeType: "text/plain",
          fileSizeKB: 8,
          dataUrl: "data:text/plain;base64,U2ltdWxhdGVkIE1QSS1HSC0xMDA5IEdoYW5hIENhcmQgSWRlbnRpdHkgUmVjb3Jk",
          uploadedAt: "2025-10-12",
          uploadedBy: "Medora Identity Registry (Simulated)",
          verificationStatus: "Verified",
          expiryDate: "2030-10-12",
          restricted: true
        },
        {
          id: "IDOC-1009-2",
          mpiId: "MPI-GH-1009",
          docTypeKey: "degree_cert",
          category: "Education & Qualifications",
          title: "MBChB Medical Degree (Simulated MPI Record)",
          fileName: "MPI1009_MBChB_Degree.txt",
          mimeType: "text/plain",
          fileSizeKB: 14,
          dataUrl: "data:text/plain;base64,U2ltdWxhdGVkIE1QSS1HSC0xMDA5IE1CQ2hCIE1lZGljYWwgRGVncmVl",
          uploadedAt: "2025-10-12",
          uploadedBy: "Medora Identity Registry (Simulated)",
          verificationStatus: "Verified",
          expiryDate: "",
          restricted: false
        },
        {
          id: "IDOC-1010-1",
          mpiId: "MPI-GH-1010",
          docTypeKey: "prof_licence",
          category: "Professional Licences & Credentials",
          title: "Pharmacy Council Practice Licence (Simulated MPI Record)",
          fileName: "MPI1010_PCG_Licence.txt",
          mimeType: "text/plain",
          fileSizeKB: 11,
          dataUrl: "data:text/plain;base64,U2ltdWxhdGVkIE1QSS1HSC0xMDEwIFBoYXJtYWN5IENvdW5jaWwgTGljZW5jZQ==",
          uploadedAt: "2026-01-05",
          uploadedBy: "Medora Identity Registry (Simulated)",
          verificationStatus: "Uploaded — Pending Verification",
          expiryDate: "2026-12-31",
          restricted: false
        }
      ],
      onboardingDrafts: [
        {
          draftId: "DRAFT-101",
          step: 2,
          identityMode: "existing",
          identitySearch: "",
          pendingIdentityRequestId: "",
          newIdentity: { fullName: "", dob: "", email: "", phone: "", address: "", nationality: "Ghanaian", category: "Clinical", profession: "", council: "Pharmacy Council of Ghana", qualifications: "", licenceNumber: "" },
          mpiId: "MPI-GH-1010",
          staffId: "EMP-009",
          facility: "Korle Bu Medora Clinic",
          employmentScope: "Clinical Pharmacy",
          department: "Pharmacy",
          designation: "Dispensing Pharmacist",
          reportingManager: "Pharm. Akosua Boateng",
          startDate: "2026-12-10",
          contractType: "Full-Time",
          contractStart: "2026-12-10",
          contractEnd: "2027-12-09",
          workingHours: "40 hrs/week",
          compType: "Monthly Salary + Bonus",
          monthlySalary: 6400,
          defaultBonus: 400,
          perHourRate: 0,
          perPatientRate: 0,
          perConsultationRate: 0,
          otherEarnings: 250,
          paymentDetails: { method: "Mobile Money", accountHolderName: "Pharm. Selorm Dzidzienyo", momoProvider: "MTN MoMo (Demo)", momoNumber: "0204419920" },
          docs: {},
          additionalDocs: []
        }
      ],
      identityRegistrationRequests: [
        {
          id: "IDREQ-101",
          fullName: "Dr. Mensah Bonsu",
          email: "mensah.bonsu@medora.demo",
          phone: "+233 24 888 1234",
          profession: "Orthopedic Surgeon",
          requestedBy: "Kwame Boateng",
          requestedAt: "2026-12-02",
          status: "Pending Identity Verification"
        }
      ],
      recruitmentJobs: [
        {
          id: "JOB-001",
          title: "Clinical Pharmacist",
          department: "Pharmacy",
          facility: "Korle Bu Medora Clinic",
          vacancies: 2,
          employmentType: "Full-Time",
          qualifications: "BPharm / PharmD",
          experience: "2+ years hospital pharmacy",
          licenceReq: "Pharmacy Council of Ghana (Active)",
          compRange: "GHS 6,000 – 7,500",
          shiftReq: "Morning & Evening Rotation",
          description: "Clinical medication review, inpatient & outpatient dispensing oversight.",
          reportingManager: "Pharm. Akosua Boateng",
          deadline: "2026-12-28",
          approvalStatus: "HR Approved (Posted)"
        },
        {
          id: "JOB-002",
          title: "Medical Laboratory Scientist",
          department: "Laboratory",
          facility: "Korle Bu Medora Clinic",
          vacancies: 1,
          employmentType: "Contract",
          qualifications: "BSc Medical Laboratory Science",
          experience: "1+ year clinical lab",
          licenceReq: "Allied Health Professions Council",
          compRange: "GHS 35 / patient",
          shiftReq: "Morning Shift",
          description: "Hematology and clinical chemistry diagnostics.",
          reportingManager: "Lab Director",
          deadline: "2026-12-20",
          approvalStatus: "Pending HR Approval"
        }
      ],
      candidates: [
        {
          id: "CAN-001",
          jobId: "JOB-001",
          fullName: "Pharm. Selorm Dzidzienyo",
          email: "selorm.d@medora.demo",
          phone: "+233 20 441 9920",
          qualifications: "PharmD (KNUST)",
          experience: "3 years at Ridge Hospital",
          expectedComp: "GHS 6,800",
          stage: "Offer Accepted",
          linkedMpiId: "MPI-GH-1010",
          feedback: "Strong clinical pharmacology interview.",
          history: ["Applied (2026-11-10)", "Shortlisted (2026-11-15)", "Interviewed (2026-11-22)", "Offer Accepted (2026-12-01)"]
        },
        {
          id: "CAN-002",
          jobId: "JOB-001",
          fullName: "Pharm. Esi Mansa",
          email: "esi.mansa@demo.gh",
          phone: "+233 24 111 2233",
          qualifications: "BPharm (UG)",
          experience: "2 years community pharmacy",
          expectedComp: "GHS 6,200",
          stage: "Interview",
          linkedMpiId: "",
          feedback: "Scheduled for panel review.",
          history: ["Applied (2026-11-18)", "Screening (2026-11-24)", "Interview (2026-12-02)"]
        }
      ],
      compensationHistory: [
        { id: "CH-001", staffId: "EMP-001", model: "Combination Compensation", baseAmount: 9500, rate: 45, effectiveDate: "2026-01-01", frequency: "Monthly", allowances: 500, incentives: 800, contractRef: "CON-2023-001", approvalStatus: "Approved" },
        { id: "CH-002", staffId: "EMP-002", model: "Monthly Salary + Bonus", baseAmount: 6800, rate: 0, effectiveDate: "2026-01-01", frequency: "Monthly", allowances: 350, incentives: 600, contractRef: "CON-2024-002", approvalStatus: "Approved" }
      ],
      cpdActivities: [
        { id: "CPD-001", staffId: "EMP-002", title: "Antimicrobial Stewardship Workshop", date: "2026-10-15", credits: 6, status: "Registry Verified", regulator: "Pharmacy Council of Ghana" },
        { id: "CPD-002", staffId: "EMP-002", title: "Clinical Pharmacokinetics Seminar", date: "2026-11-20", credits: 2, status: "Pending Verification", regulator: "Pharmacy Council of Ghana" },
        { id: "CPD-003", staffId: "EMP-003", title: "Emergency Triage Self-Study", date: "2026-11-05", credits: 6, status: "Self-Reported", regulator: "Nursing and Midwifery Council (Ghana)" },
        { id: "CPD-004", staffId: "EMP-006", title: "Dispensing Safety Update", date: "2026-11-12", credits: 4, status: "Reconciliation Required", regulator: "Pharmacy Council of Ghana" },
        { id: "CPD-005", staffId: "EMP-001", title: "Unaccredited Online Webinar", date: "2026-10-02", credits: 3, status: "Rejected", regulator: "Medical and Dental Council (Ghana)" }
      ],
      shiftSwapRequests: [
        { id: "SWP-001", staffId: "EMP-001", facility: "Korle Bu Medora Clinic", currentDate: "2026-12-04", currentShift: "Morning", targetStaffId: "EMP-005", reason: "CME Seminar", status: "Pending" }
      ],
      hrRequests: [
        { id: "HRQ-001", staffId: "EMP-001", type: "Employment Confirmation Letter", details: "For bank mortgage application", date: "2026-12-01", status: "Open" }
      ],
      exitRequests: [
        {
          id: "EXT-001",
          staffId: "EMP-006",
          facility: "Korle Bu Medora Clinic",
          reason: "Completing locum contract term",
          submissionDate: "2026-11-25",
          lastWorkingDay: "2026-12-31",
          stage: "HR Review", // Resignation Request -> Manager Approval -> HR Review -> Notice Period -> Clearance -> Completed
          managerApproved: true,
          hrReviewed: false,
          clearance: { itAccess: false, financeSettlement: false, clinicalAssets: true, hrExitInterview: false }
        },
        {
          id: "EXT-002",
          staffId: "EMP-003",
          facility: "Korle Bu Medora Clinic",
          reason: "Relocating to regional teaching hospital",
          submissionDate: "2026-12-01",
          lastWorkingDay: "2027-01-15",
          stage: "Manager Approval",
          managerApproved: false,
          hrReviewed: false,
          clearance: { itAccess: false, financeSettlement: false, clinicalAssets: false, hrExitInterview: false }
        },
        {
          id: "EXT-003",
          staffId: "EMP-005",
          facility: "Korle Bu Medora Clinic",
          reason: "Pursuing postgraduate fellowship",
          submissionDate: "2026-11-18",
          lastWorkingDay: "2026-12-20",
          stage: "Notice Period",
          managerApproved: true,
          hrReviewed: true,
          clearance: { itAccess: true, financeSettlement: false, clinicalAssets: true, hrExitInterview: false }
        }
      ],
      staffRecords: [
        {
          id: "EMP-001",
          mpiId: "MPI-GH-1001",
          fullName: "Dr. Kofi Owusu-Ansah",
          facility: "Korle Bu Medora Clinic",
          department: "General Medicine",
          designation: "Senior Medical Officer",
          employmentScope: "Clinical Practice",
          startDate: "2023-03-01",
          status: "Active",
          contractType: "Permanent",
          contractStart: "2023-03-01",
          contractEnd: "",
          reportingManager: "Medical Director",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Combination",
            monthlySalary: 9500,
            defaultBonus: 800,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 45,
            otherEarnings: 500,
            allowDuplicateActivity: false
          },
          paymentDetails: {
            method: "Bank Transfer",
            accountHolderName: "Dr. Kofi Owusu-Ansah",
            bankName: "GCB Bank (Demo)",
            branchName: "Korle Bu Branch",
            accountNumber: "1029384756101",
            bankCode: "GCB-011",
            accountType: "Current",
            verificationStatus: "Verified",
            proofDocId: "",
            history: [{ at: "2023-03-01", by: "Finance Approver (Demo)", action: "Initial Bank Transfer Verified" }]
          }
        },
        {
          id: "EMP-002",
          mpiId: "MPI-GH-1002",
          fullName: "Pharm. Akosua Boateng",
          facility: "Korle Bu Medora Clinic",
          department: "Pharmacy",
          designation: "Lead Clinical Pharmacist",
          employmentScope: "Clinical Pharmacy",
          startDate: "2024-01-15",
          status: "Active",
          contractType: "Full-Time",
          contractStart: "2024-01-15",
          contractEnd: "2027-01-14",
          reportingManager: "Head of Pharmacy",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Monthly Salary + Bonus",
            monthlySalary: 6800,
            defaultBonus: 600,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 0,
            otherEarnings: 350,
            allowDuplicateActivity: false
          },
          paymentDetails: {
            method: "Mobile Money",
            accountHolderName: "Akosua Boateng",
            momoProvider: "MTN MoMo (Demo)",
            momoNumber: "0244556677",
            verificationStatus: "Verified",
            proofDocId: "",
            history: [{ at: "2024-01-15", by: "Finance Approver (Demo)", action: "Initial Mobile Money Verified" }]
          }
        },
        {
          id: "EMP-003",
          mpiId: "MPI-GH-1003",
          fullName: "Nurse Ama Darko",
          facility: "Korle Bu Medora Clinic",
          department: "Nursing",
          designation: "Senior Staff Nurse",
          employmentScope: "Outpatient & Ward Nursing",
          startDate: "2022-07-01",
          status: "Active",
          contractType: "Permanent",
          contractStart: "2022-07-01",
          contractEnd: "",
          reportingManager: "Chief Nursing Officer",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Per-Hour Fee",
            monthlySalary: 0,
            defaultBonus: 250,
            perPatientRate: 0,
            perHourRate: 42.5,
            perConsultationRate: 0,
            otherEarnings: 200,
            allowDuplicateActivity: false
          },
          paymentDetails: {
            method: "Bank Transfer",
            accountHolderName: "Ama Darko",
            bankName: "Ecobank Ghana (Demo)",
            branchName: "Ring Road Central",
            accountNumber: "1441002299881",
            bankCode: "ECO-004",
            accountType: "Savings",
            verificationStatus: "Pending Verification",
            proofDocId: "",
            history: [{ at: "2026-11-29", by: "Abena Mensah", action: "Updated Bank Account (Pending Independent Verification)" }]
          }
        },
        {
          id: "EMP-004",
          mpiId: "MPI-GH-1004",
          fullName: "Yaw Agyeman",
          facility: "Korle Bu Medora Clinic",
          department: "Laboratory",
          designation: "Medical Laboratory Scientist",
          employmentScope: "Diagnostics",
          startDate: "2024-06-01",
          status: "Active",
          contractType: "Contractual",
          contractStart: "2024-06-01",
          contractEnd: "2027-05-31",
          reportingManager: "Lab Director",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Per-Patient Fee",
            monthlySalary: 0,
            defaultBonus: 0,
            perPatientRate: 35,
            perHourRate: 0,
            perConsultationRate: 0,
            otherEarnings: 300,
            allowDuplicateActivity: false
          }
        },
        {
          id: "EMP-005",
          mpiId: "MPI-GH-1005",
          fullName: "Dr. Efua Sarpong",
          facility: "Korle Bu Medora Clinic",
          department: "Pediatrics",
          designation: "Consultant Pediatrician",
          employmentScope: "Specialist Pediatrics",
          startDate: "2025-02-01",
          status: "Active",
          contractType: "Part-Time",
          contractStart: "2025-02-01",
          contractEnd: "2027-01-31",
          reportingManager: "Medical Director",
          workingHours: "24 hrs/week",
          compensation: {
            type: "Per-Consultation Fee",
            monthlySalary: 0,
            defaultBonus: 0,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 120,
            otherEarnings: 0,
            allowDuplicateActivity: false
          }
        },
        {
          id: "EMP-006",
          mpiId: "MPI-GH-1006",
          fullName: "Pharm. Kwabena Nkrumah",
          facility: "Korle Bu Medora Clinic",
          department: "Pharmacy",
          designation: "Locum Pharmacist",
          employmentScope: "Evening Dispensary",
          startDate: "2026-01-10",
          status: "Active",
          contractType: "Locum",
          contractStart: "2026-01-10",
          contractEnd: "2026-12-31",
          reportingManager: "Pharm. Akosua Boateng",
          workingHours: "20 hrs/week",
          compensation: {
            type: "Per-Hour Fee",
            monthlySalary: 0,
            defaultBonus: 0,
            perPatientRate: 0,
            perHourRate: 65,
            perConsultationRate: 0,
            otherEarnings: 0,
            allowDuplicateActivity: false
          }
        },
        {
          id: "EMP-007",
          mpiId: "MPI-GH-1007",
          fullName: "Nurse Adwoa Frimpong",
          facility: "Korle Bu Medora Clinic",
          department: "Nursing",
          designation: "Senior Midwife",
          employmentScope: "Maternity Ward",
          startDate: "2023-09-01",
          status: "Active",
          contractType: "Permanent",
          contractStart: "2023-09-01",
          contractEnd: "",
          reportingManager: "Matron",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Monthly Salary + Bonus",
            monthlySalary: 5400,
            defaultBonus: 400,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 0,
            otherEarnings: 250,
            allowDuplicateActivity: false
          }
        },
        {
          id: "EMP-008",
          mpiId: "MPI-GH-1008",
          fullName: "Kojo Mensah-Bonsu",
          facility: "Korle Bu Medora Clinic",
          department: "Pharmacy",
          designation: "Pharmacy Technician",
          employmentScope: "Dispensary Support",
          startDate: "2025-08-01",
          status: "On Probation",
          contractType: "Temporary",
          contractStart: "2025-08-01",
          contractEnd: "2027-01-31",
          reportingManager: "Lead Pharmacist",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Monthly Salary + Bonus",
            monthlySalary: 3200,
            defaultBonus: 150,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 0,
            otherEarnings: 100,
            allowDuplicateActivity: false
          }
        },
        {
          id: "EMP-HR-001",
          mpiId: "MPI-GH-HR1",
          fullName: "Abena Mensah",
          facility: "Korle Bu Medora Clinic",
          department: "Administration & HR",
          designation: "HR & Payroll Administrator",
          employmentScope: "Human Resources & Payroll",
          startDate: "2023-01-15",
          status: "Active",
          contractType: "Permanent",
          contractStart: "2023-01-15",
          contractEnd: "",
          reportingManager: "Dr. Samuel Osei (Hospital Administrator)",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Monthly Salary + Bonus",
            monthlySalary: 7200,
            defaultBonus: 500,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 0,
            otherEarnings: 300,
            allowDuplicateActivity: false
          }
        },
        {
          id: "EMP-HR-002",
          mpiId: "MPI-GH-HR2",
          fullName: "Kwame Boateng",
          facility: "Korle Bu Medora Clinic",
          department: "Administration & HR",
          designation: "Payroll & Compliance Officer",
          employmentScope: "Human Resources & Payroll",
          startDate: "2024-03-01",
          status: "Active",
          contractType: "Full-Time",
          contractStart: "2024-03-01",
          contractEnd: "2027-02-28",
          reportingManager: "Dr. Nana Yaw Boadi (Hospital Administrator)",
          workingHours: "40 hrs/week",
          compensation: {
            type: "Monthly Salary + Bonus",
            monthlySalary: 6100,
            defaultBonus: 400,
            perPatientRate: 0,
            perHourRate: 0,
            perConsultationRate: 0,
            otherEarnings: 200,
            allowDuplicateActivity: false
          }
        }
      ],
      documents: [
        {
          id: "DOC-001",
          staffId: "EMP-001",
          category: "Employment & Contracts",
          title: "Permanent Medical Officer Contract — 2023",
          fileName: "EMP001_Contract_2023.txt",
          mimeType: "text/plain",
          fileSizeKB: 12,
          dataUrl: "data:text/plain;base64,TUVET1JBIEhFQUxUSENBUkUgLSBQZXJtYW5lbnQgRW1wbG95bWVudCBDb250cmFjdCAoRU1QLTAwMSk=",
          uploadedAt: "2023-03-01",
          uploadedBy: "Abena Mensah",
          verificationStatus: "Verified",
          expiryDate: "",
          version: 1,
          versions: [],
          archived: false,
          restricted: true
        },
        {
          id: "DOC-002",
          staffId: "EMP-002",
          category: "Professional Licences & Credentials",
          title: "Pharmacy Council Annual Retention Certificate",
          fileName: "PCG_Retention_2026_Akosua.txt",
          mimeType: "text/plain",
          fileSizeKB: 10,
          dataUrl: "data:text/plain;base64,UGhhcm1hY3kgQ291bmNpbCBvZiBHaGFuYSAtIEFubnVhbCBSZXRlbnRpb24gQ2VydGlmaWNhdGUgMjAyNg==",
          uploadedAt: "2026-01-12",
          uploadedBy: "Abena Mensah",
          verificationStatus: "Verified",
          expiryDate: "2026-12-18",
          version: 1,
          versions: [],
          archived: false,
          restricted: false
        },
        {
          id: "DOC-003",
          staffId: "EMP-003",
          category: "Education & Qualifications",
          title: "BSc Nursing Degree & NMC Pin Verification",
          fileName: "AmaDarko_BSc_Nursing.txt",
          mimeType: "text/plain",
          fileSizeKB: 15,
          dataUrl: "data:text/plain;base64,QlNjIE51cnNpbmcgRGVncmVlIC0gTnVyc2UgQW1hIERhcmtvIChFTVAtMDAzKQ==",
          uploadedAt: "2022-07-01",
          uploadedBy: "Abena Mensah",
          verificationStatus: "Verified",
          expiryDate: "",
          version: 1,
          versions: [],
          archived: false,
          restricted: false
        }
      ],
      licences: [
        {
          id: "LIC-001",
          staffId: "EMP-001",
          mpiId: "MPI-GH-1001",
          regulator: "Medical and Dental Council (Ghana)",
          licenceNumber: "MDC/RN/2026/4412",
          issueDate: "2026-01-01",
          nominalExpiryDate: "2026-12-31",
          actualRegulatoryDeadline: "2026-12-31",
          verificationStatus: "Verified",
          cpdRequired: 25,
          cpdCouncilConfirmed: 22,
          cpdPendingVerification: 3,
          cpdSelfReported: 4,
          lastRegistrySync: "2026-11-28 09:15",
          syncStatus: "Council Confirmed",
          renewalHistory: [
            { year: 2025, renewedOn: "2024-12-18", status: "Completed" },
            { year: 2026, renewedOn: "2025-12-20", status: "Completed" }
          ]
        },
        {
          id: "LIC-002",
          staffId: "EMP-002",
          mpiId: "MPI-GH-1002",
          regulator: "Pharmacy Council of Ghana",
          licenceNumber: "PCG/PH/2026/1892",
          issueDate: "2026-01-01",
          nominalExpiryDate: "2026-12-31",
          actualRegulatoryDeadline: "2026-12-18", // Distinct from nominal expiry!
          verificationStatus: "Verified",
          cpdRequired: 20,
          cpdCouncilConfirmed: 16,
          cpdPendingVerification: 2,
          cpdSelfReported: 5,
          lastRegistrySync: "2026-12-01 14:20",
          syncStatus: "Pending Verification",
          renewalHistory: [
            { year: 2025, renewedOn: "2024-12-10", status: "Completed" }
          ]
        },
        {
          id: "LIC-003",
          staffId: "EMP-003",
          mpiId: "MPI-GH-1003",
          regulator: "Nursing and Midwifery Council (Ghana)",
          licenceNumber: "NMC/PIN/2025/7731",
          issueDate: "2025-01-01",
          nominalExpiryDate: "2026-12-31",
          actualRegulatoryDeadline: "2026-11-25", // Already past deadline -> Expired!
          verificationStatus: "Expired",
          cpdRequired: 15,
          cpdCouncilConfirmed: 10,
          cpdPendingVerification: 0,
          cpdSelfReported: 6,
          lastRegistrySync: "2026-11-20 11:05",
          syncStatus: "Self-Reported",
          renewalHistory: []
        },
        {
          id: "LIC-004",
          staffId: "EMP-004",
          mpiId: "MPI-GH-1004",
          regulator: "Allied Health Professions Council",
          licenceNumber: "AHPC/MLS/2026/0934",
          issueDate: "2026-03-01",
          nominalExpiryDate: "2027-02-28",
          actualRegulatoryDeadline: "2027-02-15",
          verificationStatus: "Verified",
          cpdRequired: 20,
          cpdCouncilConfirmed: 20,
          cpdPendingVerification: 0,
          cpdSelfReported: 2,
          lastRegistrySync: "2026-11-30 16:40",
          syncStatus: "Council Confirmed",
          renewalHistory: []
        },
        {
          id: "LIC-005",
          staffId: "EMP-005",
          mpiId: "MPI-GH-1005",
          regulator: "Medical and Dental Council (Ghana)",
          licenceNumber: "MDC/SP/2026/2208",
          issueDate: "2026-01-01",
          nominalExpiryDate: "2027-01-31",
          actualRegulatoryDeadline: "2027-01-10",
          verificationStatus: "Verified",
          cpdRequired: 25,
          cpdCouncilConfirmed: 26,
          cpdPendingVerification: 0,
          cpdSelfReported: 0,
          lastRegistrySync: "2026-12-01 08:30",
          syncStatus: "Council Confirmed",
          renewalHistory: []
        },
        {
          id: "LIC-006",
          staffId: "EMP-006",
          mpiId: "MPI-GH-1006",
          regulator: "Pharmacy Council of Ghana",
          licenceNumber: "PCG/PH/2026/5540",
          issueDate: "2026-01-01",
          nominalExpiryDate: "2026-12-31",
          actualRegulatoryDeadline: "2026-12-09", // 6 days remaining -> Renewal Due!
          verificationStatus: "Verification Pending",
          cpdRequired: 20,
          cpdCouncilConfirmed: 12,
          cpdPendingVerification: 4,
          cpdSelfReported: 4,
          lastRegistrySync: "2026-11-29 10:00",
          syncStatus: "Sync Failed",
          renewalHistory: []
        },
        {
          id: "LIC-007",
          staffId: "EMP-007",
          mpiId: "MPI-GH-1007",
          regulator: "Nursing and Midwifery Council (Ghana)",
          licenceNumber: "NMC/MW/2026/6102",
          issueDate: "2026-04-01",
          nominalExpiryDate: "2027-03-31",
          actualRegulatoryDeadline: "2027-03-15",
          verificationStatus: "Verified",
          cpdRequired: 15,
          cpdCouncilConfirmed: 15,
          cpdPendingVerification: 0,
          cpdSelfReported: 0,
          lastRegistrySync: "2026-11-15 09:00",
          syncStatus: "Council Confirmed",
          renewalHistory: []
        }
      ],
      reminderSchedule: {
        days90: true,
        days60: true,
        days30: true,
        days7: true,
        deadlineReached: true,
        emailNotify: true,
        inAppNotify: true
      },
      registrySyncHistory: [
        {
          id: "SYNC-101",
          timestamp: "2026-12-01 14:20",
          council: "Pharmacy Council of Ghana",
          staffId: "EMP-002",
          status: "Partial / Pending Verification",
          details: "Simulated PCG Registry response: 16 CPD credits confirmed; 2 credits awaiting workshop host upload."
        },
        {
          id: "SYNC-100",
          timestamp: "2026-11-29 10:00",
          council: "Pharmacy Council of Ghana",
          staffId: "EMP-006",
          status: "Sync Failed",
          details: "Simulated registry timeout (demo). Retry recommended."
        }
      ],
      shiftDefinitions: [
        { id: "SHF-M", name: "Morning", code: "M", time: "07:00 – 15:00", hours: 8, startHour: 7, endHour: 15 },
        { id: "SHF-E", name: "Evening", code: "E", time: "15:00 – 23:00", hours: 8, startHour: 15, endHour: 23 },
        { id: "SHF-N", name: "Night", code: "N", time: "23:00 – 07:00", hours: 8, startHour: 23, endHour: 31 },
        { id: "SHF-G", name: "General", code: "G", time: "08:00 – 17:00", hours: 9, startHour: 8, endHour: 17 },
        { id: "SHF-OC", name: "On-Call", code: "OC", time: "24h Escalation", hours: 0, startHour: 0, endHour: 24 }
      ],
      shiftTemplates: [
        { id: "TPL-M", name: "Fixed Morning Shift", mode: "fixed", shift: "Morning", daysOfWeek: [1, 2, 3, 4, 5, 6, 0], description: "07:00 – 15:00 across selected dates" },
        { id: "TPL-E", name: "Fixed Evening Shift", mode: "fixed", shift: "Evening", daysOfWeek: [1, 2, 3, 4, 5, 6, 0], description: "15:00 – 23:00 across selected dates" },
        { id: "TPL-N", name: "Fixed Night Shift", mode: "fixed", shift: "Night", daysOfWeek: [1, 2, 3, 4, 5, 6, 0], description: "23:00 – 07:00 across selected dates" },
        { id: "TPL-5D", name: "Five-Day Working Pattern", mode: "weekdays", shift: "General", daysOfWeek: [1, 2, 3, 4, 5], description: "Mon–Fri General Shift (08:00 – 17:00), Sat–Sun Off Duty" },
        { id: "TPL-ROT", name: "Rotating Shift Pattern", mode: "rotating", shifts: ["Morning", "Evening", "Night"], daysOfWeek: [1, 2, 3, 4, 5, 6, 0], description: "Cycles Morning → Evening → Night per employee/day" },
        { id: "TPL-CUS", name: "Custom Department Schedule", mode: "custom", shift: "Morning", daysOfWeek: [1, 2, 3, 4, 5], description: "Configurable department template" }
      ],
      rosterVersions: [
        { id: "VER-001", facility: "Korle Bu Medora Clinic", department: "All", period: "2026-12-03 to 2026-12-09", action: "Initial Seed Published", actor: "Abena Mensah", timestamp: "2026-12-02 16:30", shiftCount: 8 }
      ],
      rosterNotifications: [],
      rosters: [
        { id: "ROS-001", facility: "Korle Bu Medora Clinic", department: "General Medicine", staffId: "EMP-001", date: "2026-12-03", shift: "Morning", status: "Published" },
        { id: "ROS-002", facility: "Korle Bu Medora Clinic", department: "General Medicine", staffId: "EMP-001", date: "2026-12-04", shift: "Morning", status: "Published" },
        { id: "ROS-003", facility: "Korle Bu Medora Clinic", department: "Pharmacy", staffId: "EMP-002", date: "2026-12-03", shift: "Morning", status: "Published" },
        { id: "ROS-004", facility: "Korle Bu Medora Clinic", department: "Pharmacy", staffId: "EMP-006", date: "2026-12-03", shift: "Evening", status: "Published" },
        // Intentional conflicts for demonstration:
        // 1) EMP-003 has an Expired licence AND is scheduled on 2026-12-03
        { id: "ROS-005", facility: "Korle Bu Medora Clinic", department: "Nursing", staffId: "EMP-003", date: "2026-12-03", shift: "Morning", status: "Published" },
        // 2) EMP-003 overlapping shift on same day
        { id: "ROS-006", facility: "Korle Bu Medora Clinic", department: "Nursing", staffId: "EMP-003", date: "2026-12-03", shift: "Evening", status: "Draft" },
        { id: "ROS-007", facility: "Korle Bu Medora Clinic", department: "Laboratory", staffId: "EMP-004", date: "2026-12-03", shift: "Morning", status: "Published" },
        { id: "ROS-008", facility: "Korle Bu Medora Clinic", department: "Pediatrics", staffId: "EMP-005", date: "2026-12-04", shift: "Morning", status: "Published" },
        // 3) EMP-002 scheduled on 2026-12-08 which overlaps with pending leave request LV-001 if approved
        { id: "ROS-009", facility: "Korle Bu Medora Clinic", department: "Pharmacy", staffId: "EMP-002", date: "2026-12-08", shift: "Morning", status: "Published" }
      ],
      publicHolidays: [
        { id: "HOL-001", date: "2026-12-04", name: "Farmers' Day", type: "Public Holiday" },
        { id: "HOL-002", date: "2026-12-25", name: "Christmas Day", type: "Public Holiday" },
        { id: "HOL-003", date: "2026-12-26", name: "Boxing Day", type: "Public Holiday" },
        { id: "HOL-004", date: "2026-12-28", name: "Boxing Day Observed", type: "General Holiday" }
      ],
      schedulingConstraints: {
        tier1Hard: {
          label: "Prototype Regulatory Hard Constraints (Act 857 Demo Rules — Not Legal Advice)",
          maxWeeklyHours: 48,
          minRestHoursBetweenShifts: 11,
          requireValidLicence: true,
          preventOverlappingShifts: true,
          preventApprovedLeaveOverlap: true
        },
        tier2BestPractice: {
          minStaffPerShift: 1,
          maxConsecutiveShifts: 5,
          preferredRestHours: 12,
          rotateNightShifts: true,
          departmentCoverage: {
            "Nursing": { Morning: 3, Evening: 2, Night: 2 },
            "General Medicine": { Morning: 2, Evening: 2, Night: 1 },
            "Pharmacy": { Morning: 2, Evening: 1, Night: 1 },
            "Laboratory": { Morning: 2, Evening: 1, Night: 1 },
            "Pediatrics": { Morning: 2, Evening: 1, Night: 1 },
            "Administration & HR": { Morning: 1, Evening: 0, Night: 0 }
          }
        },
        tier3Preferences: [
          { staffId: "EMP-001", preferredShift: "Morning", unavailableDates: ["2026-12-06"], notes: "Prefers morning clinics" },
          { staffId: "EMP-005", preferredShift: "Morning", unavailableDates: ["2026-12-05", "2026-12-06"], notes: "Part-time Tue/Thu/Fri" },
          { staffId: "EMP-006", preferredShift: "Evening", unavailableDates: [], notes: "Locum evening coverage" }
        ]
      },
      onCallSchedules: [
        {
          id: "OC-001",
          facility: "Korle Bu Medora Clinic",
          department: "General Medicine",
          staffId: "EMP-001",
          startTime: "2026-12-03 18:00",
          endTime: "2026-12-04 07:00",
          primaryContact: "+233 24 410 2201",
          backupContact: "Dr. Efua Sarpong (+233 24 770 9123)",
          escalationLevel: "Level 1 — Primary Physician",
          availabilityStatus: "Active On-Call",
          heartbeatLinked: true
        },
        {
          id: "OC-002",
          facility: "Korle Bu Medora Clinic",
          department: "Pharmacy",
          staffId: "EMP-002",
          startTime: "2026-12-03 18:00",
          endTime: "2026-12-04 07:00",
          primaryContact: "+233 24 512 8830",
          backupContact: "Pharm. Kwabena Nkrumah (+233 26 902 3311)",
          escalationLevel: "Level 1 — Pharmacy Escalation",
          availabilityStatus: "Standby",
          heartbeatLinked: true
        }
      ],
      attendanceRecords: [
        {
          id: "ATT-001",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-001",
          date: "2026-12-01",
          shift: "Morning",
          checkIn: "06:55",
          checkOut: "15:08",
          source: "Biometric Terminal",
          terminalId: "BIO-KB-01",
          gpsLocation: "",
          workingHours: 8.2,
          verificationStatus: "Verified",
          attendanceStatus: "Present",
          correctionHistory: []
        },
        {
          id: "ATT-002",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-002",
          date: "2026-12-01",
          shift: "Morning",
          checkIn: "07:02",
          checkOut: "15:05",
          source: "GPS Mobile",
          terminalId: "",
          gpsLocation: "Korle Bu Medora Clinic (5.537°N, 0.227°W)",
          workingHours: 8.0,
          verificationStatus: "Verified",
          attendanceStatus: "Present",
          correctionHistory: []
        },
        {
          id: "ATT-003",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-003",
          date: "2026-12-01",
          shift: "Morning",
          checkIn: "07:45",
          checkOut: "15:00",
          source: "Biometric Terminal",
          terminalId: "BIO-KB-02",
          gpsLocation: "",
          workingHours: 7.25,
          verificationStatus: "Exception",
          attendanceStatus: "Late Arrival",
          correctionHistory: []
        },
        {
          id: "ATT-004",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-005",
          date: "2026-12-02",
          shift: "Morning",
          checkIn: "08:00",
          checkOut: "16:00",
          source: "Manual Entry",
          terminalId: "",
          gpsLocation: "",
          workingHours: 8.0,
          verificationStatus: "Verified",
          attendanceStatus: "Present",
          correctionHistory: [{ at: "2026-12-02 16:30", by: "Abena Mensah", reason: "Clinician forgot badge during pediatric rounds" }]
        },
        {
          id: "ATT-005",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-006",
          date: "2026-12-02",
          shift: "Evening",
          checkIn: "15:00",
          checkOut: "",
          source: "GPS Mobile",
          terminalId: "",
          gpsLocation: "Korle Bu Medora Clinic (5.537°N, 0.227°W)",
          workingHours: 0,
          verificationStatus: "Exception",
          attendanceStatus: "Missing Check-Out",
          correctionHistory: []
        },
        {
          id: "ATT-006",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-004",
          date: "2026-12-02",
          shift: "Morning",
          checkIn: "07:00",
          checkOut: "15:00",
          source: "Biometric Terminal",
          terminalId: "BIO-KB-01",
          gpsLocation: "",
          workingHours: 8.0,
          verificationStatus: "Verified",
          attendanceStatus: "Present",
          correctionHistory: []
        }
      ],
      attendanceExceptions: [
        {
          id: "EXC-001",
          attendanceId: "ATT-003",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-003",
          date: "2026-12-01",
          type: "Late Arrival",
          details: "Checked in at 07:45 for 07:00 Morning shift (45 mins late).",
          status: "Open",
          resolutionNote: ""
        },
        {
          id: "EXC-002",
          attendanceId: "ATT-005",
          facility: "Korle Bu Medora Clinic",
          staffId: "EMP-006",
          date: "2026-12-02",
          type: "Missing Check-Out",
          details: "GPS mobile check-in recorded at 15:00; no check-out event found.",
          status: "Open",
          resolutionNote: ""
        }
      ],
      productivityRecords: [
        { staffId: "EMP-001", period: "2026-12", approvedHours: 164, eligibleConsultations: 68, patientActivity: 74, dispensingVolume: 0, dispensingContributesToPay: false },
        { staffId: "EMP-002", period: "2026-12", approvedHours: 160, eligibleConsultations: 12, patientActivity: 140, dispensingVolume: 410, dispensingContributesToPay: false },
        { staffId: "EMP-003", period: "2026-12", approvedHours: 152, eligibleConsultations: 0, patientActivity: 95, dispensingVolume: 0, dispensingContributesToPay: false },
        { staffId: "EMP-004", period: "2026-12", approvedHours: 160, eligibleConsultations: 0, patientActivity: 118, dispensingVolume: 0, dispensingContributesToPay: false },
        { staffId: "EMP-005", period: "2026-12", approvedHours: 96, eligibleConsultations: 42, patientActivity: 42, dispensingVolume: 0, dispensingContributesToPay: false },
        { staffId: "EMP-006", period: "2026-12", approvedHours: 72, eligibleConsultations: 0, patientActivity: 85, dispensingVolume: 195, dispensingContributesToPay: false }
      ],
      leavePolicies: [
        { type: "Annual Leave", defaultAllocation: 20, paid: true, note: "Prototype demonstration policy" },
        { type: "Sick Leave", defaultAllocation: 10, paid: true, note: "Prototype demonstration policy" },
        { type: "Maternity Leave", defaultAllocation: 84, paid: true, note: "Prototype demonstration policy" },
        { type: "Paternity Leave", defaultAllocation: 5, paid: true, note: "Prototype demonstration policy" },
        { type: "Emergency Leave", defaultAllocation: 5, paid: true, note: "Prototype demonstration policy" },
        { type: "Unpaid Leave", defaultAllocation: 30, paid: false, note: "Prototype demonstration policy" }
      ],
      leaveBalances: [
        { staffId: "EMP-001", leaveType: "Annual Leave", allocated: 20, used: 6, pending: 0 },
        { staffId: "EMP-001", leaveType: "Sick Leave", allocated: 10, used: 1, pending: 0 },
        { staffId: "EMP-002", leaveType: "Annual Leave", allocated: 20, used: 4, pending: 2 },
        { staffId: "EMP-003", leaveType: "Annual Leave", allocated: 20, used: 8, pending: 0 },
        { staffId: "EMP-004", leaveType: "Annual Leave", allocated: 20, used: 3, pending: 3 },
        { staffId: "EMP-005", leaveType: "Annual Leave", allocated: 15, used: 2, pending: 0 },
        { staffId: "EMP-007", leaveType: "Annual Leave", allocated: 20, used: 5, pending: 0 },
        { staffId: "EMP-HR-001", leaveType: "Annual Leave", allocated: 20, used: 3, pending: 0 },
        { staffId: "EMP-HR-001", leaveType: "Sick Leave", allocated: 10, used: 0, pending: 0 },
        { staffId: "EMP-HR-001", leaveType: "Emergency Leave", allocated: 5, used: 1, pending: 0 },
        { staffId: "EMP-HR-002", leaveType: "Annual Leave", allocated: 20, used: 2, pending: 0 },
        { staffId: "EMP-HR-002", leaveType: "Sick Leave", allocated: 10, used: 0, pending: 0 }
      ],
      leaveRequests: [
        {
          id: "LV-001",
          staffId: "EMP-002",
          facility: "Korle Bu Medora Clinic",
          department: "Pharmacy",
          leaveType: "Annual Leave",
          startDate: "2026-12-08",
          endDate: "2026-12-09",
          durationDays: 2,
          requestDate: "2026-12-01",
          reason: "Family travel to Cape Coast",
          origin: "Employee-Submitted (Simulated)",
          status: "Pending",
          decisionBy: "",
          decisionNote: ""
        },
        {
          id: "LV-002",
          staffId: "EMP-004",
          facility: "Korle Bu Medora Clinic",
          department: "Laboratory",
          leaveType: "Annual Leave",
          startDate: "2026-12-14",
          endDate: "2026-12-16",
          durationDays: 3,
          requestDate: "2026-12-02",
          reason: "Year-end family break",
          origin: "Employee-Submitted (Simulated)",
          status: "Pending",
          decisionBy: "",
          decisionNote: ""
        },
        {
          id: "LV-003",
          staffId: "EMP-001",
          facility: "Korle Bu Medora Clinic",
          department: "General Medicine",
          leaveType: "Sick Leave",
          startDate: "2026-11-18",
          endDate: "2026-11-18",
          durationDays: 1,
          requestDate: "2026-11-18",
          reason: "Medical recovery",
          origin: "HR-Created",
          status: "Approved",
          decisionBy: "Abena Mensah",
          decisionNote: "Approved with medical note"
        },
        {
          id: "LV-004",
          staffId: "EMP-HR-001",
          facility: "Korle Bu Medora Clinic",
          department: "Administration & HR",
          leaveType: "Annual Leave",
          startDate: "2026-12-22",
          endDate: "2026-12-23",
          durationDays: 2,
          requestDate: "2026-12-03",
          reason: "Year-end personal travel",
          origin: "HR Self-Leave",
          applicantAdminId: "HR-1001",
          assignedApprover: "Dr. Samuel Osei (Hospital Administrator)",
          supportingDocName: "",
          status: "Pending",
          decisionBy: "",
          decisionNote: ""
        },
        {
          id: "LV-005",
          staffId: "EMP-HR-001",
          facility: "Korle Bu Medora Clinic",
          department: "Administration & HR",
          leaveType: "Annual Leave",
          startDate: "2026-09-10",
          endDate: "2026-09-12",
          durationDays: 3,
          requestDate: "2026-09-01",
          reason: "Personal family event",
          origin: "HR Self-Leave",
          applicantAdminId: "HR-1001",
          assignedApprover: "Dr. Samuel Osei (Hospital Administrator)",
          supportingDocName: "",
          status: "Approved",
          decisionBy: "Dr. Samuel Osei (Hospital Administrator)",
          decisionNote: "Approved"
        }
      ],
      // Configurable prototype deduction rules (NOT verified Ghanaian statutory PAYE/SSNIT rates)
      deductionConfig: {
        label: "Prototype Demo Deduction Rules (Not Verified Statutory PAYE/SSNIT)",
        enableDemoDeductions: true,
        demoIncomeTaxPercent: 10.0,
        demoSocialSecurityPercent: 5.5
      },
      payrollRuns: [
        {
          id: "PR-2026-11",
          period: "2026-11",
          periodLabel: "November 2026",
          facility: "Korle Bu Medora Clinic",
          mode: "Manual Entry",
          status: "Finalized",
          createdDate: "2026-11-25",
          finalizedDate: "2026-11-28",
          finalizedBy: "Abena Mensah",
          employeeCount: 6,
          totalGross: 38950,
          totalDeductions: 6037.25,
          totalNet: 32912.75
        },
        {
          id: "PR-2026-12",
          period: "2026-12",
          periodLabel: "December 2026",
          facility: "Korle Bu Medora Clinic",
          mode: "Manual Entry",
          status: "In Preparation",
          createdDate: "2026-12-01",
          finalizedDate: "",
          finalizedBy: "",
          employeeCount: 6,
          totalGross: 37410,
          totalDeductions: 5798.55,
          totalNet: 31611.45
        }
      ],
      payrollEntries: [
        // November 2026 finalized snapshot
        { id: "PE-1101", runId: "PR-2026-11", staffId: "EMP-001", compType: "Combination", baseSalary: 9500, hours: 0, patients: 0, consultations: 58, bonus: 800, otherEarnings: 500, deductions: 2078.55, grossPay: 13410, netPay: 11331.45, validated: true, lockedSnapshot: true },
        { id: "PE-1102", runId: "PR-2026-11", staffId: "EMP-002", compType: "Monthly Salary + Bonus", baseSalary: 6800, hours: 0, patients: 0, consultations: 0, bonus: 600, otherEarnings: 350, deductions: 1201.25, grossPay: 7750, netPay: 6548.75, validated: true, lockedSnapshot: true },
        { id: "PE-1103", runId: "PR-2026-11", staffId: "EMP-003", compType: "Per-Hour Fee", baseSalary: 0, hours: 160, patients: 0, consultations: 0, bonus: 250, otherEarnings: 200, deductions: 1123.75, grossPay: 7250, netPay: 6126.25, validated: true, lockedSnapshot: true },
        { id: "PE-1104", runId: "PR-2026-11", staffId: "EMP-004", compType: "Per-Patient Fee", baseSalary: 0, hours: 0, patients: 110, consultations: 0, bonus: 0, otherEarnings: 300, deductions: 643.25, grossPay: 4150, netPay: 3506.75, validated: true, lockedSnapshot: true },
        { id: "PE-1105", runId: "PR-2026-11", staffId: "EMP-005", compType: "Per-Consultation Fee", baseSalary: 0, hours: 0, patients: 0, consultations: 38, bonus: 0, otherEarnings: 0, deductions: 706.8, grossPay: 4560, netPay: 3853.2, validated: true, lockedSnapshot: true },
        { id: "PE-1106", runId: "PR-2026-11", staffId: "EMP-006", compType: "Per-Hour Fee", baseSalary: 0, hours: 28, patients: 0, consultations: 0, bonus: 0, otherEarnings: 0, deductions: 283.65, grossPay: 1830, netPay: 1546.35, validated: true, lockedSnapshot: true },
        // December 2026 draft/in-preparation entries
        { id: "PE-1201", runId: "PR-2026-12", staffId: "EMP-001", compType: "Combination", baseSalary: 9500, hours: 0, patients: 0, consultations: 40, bonus: 800, otherEarnings: 500, deductions: 1953, grossPay: 12600, netPay: 10647, validated: true, lockedSnapshot: false },
        { id: "PE-1202", runId: "PR-2026-12", staffId: "EMP-002", compType: "Monthly Salary + Bonus", baseSalary: 6800, hours: 0, patients: 0, consultations: 0, bonus: 600, otherEarnings: 350, deductions: 1201.25, grossPay: 7750, netPay: 6548.75, validated: true, lockedSnapshot: false },
        { id: "PE-1203", runId: "PR-2026-12", staffId: "EMP-003", compType: "Per-Hour Fee", baseSalary: 0, hours: 152, patients: 0, consultations: 0, bonus: 250, otherEarnings: 200, deductions: 1071.05, grossPay: 6910, netPay: 5838.95, validated: true, lockedSnapshot: false },
        { id: "PE-1204", runId: "PR-2026-12", staffId: "EMP-004", compType: "Per-Patient Fee", baseSalary: 0, hours: 0, patients: 100, consultations: 0, bonus: 0, otherEarnings: 300, deductions: 589, grossPay: 3800, netPay: 3211, validated: true, lockedSnapshot: false },
        { id: "PE-1205", runId: "PR-2026-12", staffId: "EMP-005", compType: "Per-Consultation Fee", baseSalary: 0, hours: 0, patients: 0, consultations: 35, bonus: 0, otherEarnings: 0, deductions: 651, grossPay: 4200, netPay: 3549, validated: true, lockedSnapshot: false },
        { id: "PE-1206", runId: "PR-2026-12", staffId: "EMP-006", compType: "Per-Hour Fee", baseSalary: 0, hours: 33, patients: 0, consultations: 0, bonus: 0, otherEarnings: 0, deductions: 333.25, grossPay: 2150, netPay: 1816.75, validated: true, lockedSnapshot: false }
      ],
      payslips: [
        { id: "PSL-202611-001", runId: "PR-2026-11", staffId: "EMP-001", staffName: "Dr. Kofi Owusu-Ansah", facility: "Korle Bu Medora Clinic", periodLabel: "November 2026", compType: "Combination", earnings: [{ label: "Base Salary", amount: 9500 }, { label: "Consultation Fees (58 × GHS 45)", amount: 2610 }, { label: "Bonus", amount: 800 }, { label: "Other Earnings", amount: 500 }], deductions: [{ label: "Prototype Demo Tax (10%)", amount: 1341 }, { label: "Prototype Demo SSNIT (5.5%)", amount: 737.55 }], grossPay: 13410, totalDeductions: 2078.55, netPay: 11331.45, generatedAt: "2026-11-28" },
        { id: "PSL-202611-002", runId: "PR-2026-11", staffId: "EMP-002", staffName: "Pharm. Akosua Boateng", facility: "Korle Bu Medora Clinic", periodLabel: "November 2026", compType: "Monthly Salary + Bonus", earnings: [{ label: "Base Salary", amount: 6800 }, { label: "Bonus", amount: 600 }, { label: "Other Earnings", amount: 350 }], deductions: [{ label: "Prototype Demo Tax (10%)", amount: 775 }, { label: "Prototype Demo SSNIT (5.5%)", amount: 426.25 }], grossPay: 7750, totalDeductions: 1201.25, netPay: 6548.75, generatedAt: "2026-11-28" }
      ],
      notifications: [
        { id: "NOT-01", title: "Expired Regulatory Licence", desc: "Nurse Ama Darko (NMC/PIN/2025/7731) passed deadline 2026-11-25.", category: "Compliance", priority: "Critical", time: "Today, 08:15", unread: true, route: "licences?status=Expired" },
        { id: "NOT-02", title: "Pharmacy Council Renewal Due", desc: "Pharm. Kwabena Nkrumah licence deadline in 6 days (2026-12-09).", category: "Compliance", priority: "Warning", time: "Today, 08:30", unread: true, route: "licences?status=Renewal Due" },
        { id: "NOT-03", title: "Pending Leave Approval", desc: "Pharm. Akosua Boateng requested 2 days Annual Leave (Dec 8–9).", category: "Leave", priority: "Normal", time: "Yesterday", unread: true, route: "leave?status=Pending" }
      ],
      auditLogs: [
        { id: "AUD-01", timestamp: "2026-12-03 08:05", actor: "Abena Mensah", category: "Payroll", action: "Opened December 2026 Payroll Draft", details: "PR-2026-12 in preparation for Korle Bu Medora Clinic" }
      ],
      settings: {
        defaultCurrency: "GHS",
        defaultPayrollMode: "Manual Entry",
        maxUploadSizeMB: 5,
        hideSalaryInGlobalSearch: true
      }
    };
  },

  get() {
    if (this._cache) {
      this.syncFromBridge();
      return this._cache;
    }
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        this._cache = this._normalizeSingleHospital(JSON.parse(raw));
        this.syncFromBridge();
        return this._cache;
      }
    } catch (e) { /* ignore corrupt storage */ }
    this._cache = this._normalizeSingleHospital(this.getInitialSeed());
    this.save();
    return this._cache;
  },

  /** Pull incoming employee leaveRequests from MedoraBridge into HR queue (deduplicated by id). */
  syncFromBridge() {
    if (!this._cache || !window.MedoraBridge || this._syncingFromBridge) return 0;
    this._syncingFromBridge = true;
    let added = 0;
    let mutated = false;
    try {
      // Safe migration: ensure synthetic Sarah Johnson (EMP-024) exists without touching EMP-003 Ama Darko
      this._cache.staffRecords = this._cache.staffRecords || [];
      if (!this._cache.staffRecords.some(s => s && s.id === "EMP-024")) {
        this._cache.staffRecords.push({
          id: "EMP-024",
          fullName: "Sarah Johnson, RN",
          role: "Nurse",
          designation: "Registered Nurse",
          department: "General Medicine & Ward 2",
          facility: "Medora Hospital",
          status: "Active",
          portalAccountId: "NUR-1024",
          facilityStaffId: "STF-NUR-24"
        });
        mutated = true;
      }

      const incoming = window.MedoraBridge.list("leaveRequests") || [];
      this._cache.leaveRequests = this._cache.leaveRequests || [];
      this._cache.leaveBalances = this._cache.leaveBalances || [];

      // Repair previously imported requests missing facility
      for (const existing of this._cache.leaveRequests) {
        if (existing && !existing.facility) {
          const emp = this._cache.staffRecords.find(s => s && s.id === existing.staffId);
          existing.facility = (emp && emp.facility) ? emp.facility : "Medora Hospital";
          mutated = true;
        }
      }

      for (const req of incoming) {
        if (!req || !req.id) continue;
        const found = this._cache.leaveRequests.find(l => l && l.id === req.id);
        if (found) {
          // Sync employee withdrawal/cancellation to HR queue
          if (req.status === "Cancelled" && found.status === "Pending") {
            found.status = "Cancelled";
            found.decisionNote = req.decisionNote || "Cancelled by employee";
            const bal = this._cache.leaveBalances.find(b => b.staffId === found.staffId && b.leaveType === found.leaveType);
            if (bal) bal.pending = Math.max(0, +((bal.pending || 0) - (found.durationDays || 0)).toFixed(1));
            mutated = true;
          }
          continue;
        }
        const emp = this._cache.staffRecords.find(s => s && s.id === req.staffId);
        const start = new Date(req.startDate || this.TODAY);
        const end = new Date(req.endDate || req.startDate || this.TODAY);
        const calcDays = Math.max(1, Math.round((end - start) / 86400000) + 1);
        const days = (typeof req.durationDays === "number" && req.durationDays > 0)
          ? req.durationDays
          : ((req.session && req.session !== "Full Day" && calcDays === 1) ? 0.5 : (Number.isFinite(calcDays) ? calcDays : 1));
        this._cache.leaveRequests.unshift({
          id: req.id,
          staffId: req.staffId,
          staffName: req.staffName || (emp ? emp.fullName : req.staffId),
          department: req.department || (emp ? emp.department : "General"),
          facility: req.facility || (emp && emp.facility ? emp.facility : "Medora Hospital"),
          leaveType: req.leaveType || "Annual Leave",
          session: req.session || "Full Day",
          reliefNurse: req.reliefNurse || "",
          startDate: req.startDate,
          endDate: req.endDate,
          durationDays: days,
          reason: req.reason || "Submitted via Employee Settings",
          status: req.status || "Pending",
          origin: req.origin || req.sourcePortal || "employee-portal"
        });
        if ((req.status || "Pending") === "Pending") {
          const bal = this._cache.leaveBalances.find(b => b.staffId === req.staffId && b.leaveType === req.leaveType);
          if (bal) bal.pending = +((bal.pending || 0) + days).toFixed(1);
        }
        added++;
      }
      if (added > 0 || mutated) this.save();
    } catch (_err) {}
    this._syncingFromBridge = false;
    return added;
  },

  /** Publish HR employee master records into MedoraBridge (safe, keyed by employee id). */
  syncEmployeesToBridge() {
    if (!this._cache || !window.MedoraBridge || !Array.isArray(this._cache.staffRecords)) return 0;
    let count = 0;
    try {
      for (const s of this._cache.staffRecords) {
        if (!s || !s.id) continue;
        // Preserve admin-managed accountStatus so HR saves never overwrite account suspensions
        const prev = window.MedoraBridge.findById("employees", s.id);
        window.MedoraBridge.upsert("employees", {
          id: s.id,
          employeeId: s.id,
          name: s.fullName || s.name || s.id,
          role: s.role || s.designation || "Staff",
          designation: s.designation || s.role || "Staff",
          department: s.department || "General",
          email: s.email || "",
          phone: s.phone || "",
          status: s.status || "Active",
          accountStatus: (prev && prev.accountStatus) ? prev.accountStatus : "Active",
          facility: s.facility || "Medora Hospital"
        }, "hr-payroll");
        count++;
      }
    } catch (_err) {}
    return count;
  },

  _normalizeSingleHospital(obj) {
    if (!obj || typeof obj !== "object") return obj;
    const legacy = new Set(["Korle Bu Medora Clinic", "City General Hospital", "Medora Medical Center"]);
    const target = "Medora Hospital";
    const walk = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          if (typeof node[i] === "string" && legacy.has(node[i])) node[i] = target;
          else if (node[i] && typeof node[i] === "object") walk(node[i]);
        }
      } else if (node && typeof node === "object") {
        for (const k of Object.keys(node)) {
          if (typeof node[k] === "string" && (k === "facility" || k === "name" || k === "activeFacility" || k === "hospital") && legacy.has(node[k])) {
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

  save() {
    if (!this._cache) return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._cache));
      if (!this._syncingBridge && window.MedoraBridge) {
        this._syncingBridge = true;
        this.syncEmployeesToBridge();
        this._syncingBridge = false;
      }
    } catch (e) { this._syncingBridge = false; /* ignore quota errors in headless */ }
  },

  resetDemoData() {
    this._cache = this.getInitialSeed();
    this.save();
    return this._cache;
  },

  escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  uid(prefix = "ID") {
    return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  },

  getActiveFacility() {
    const db = this.get();
    const saved = localStorage.getItem(this.ACTIVE_FACILITY_KEY);
    if (saved && saved !== "Korle Bu Medora Clinic" && db.facilities.some(f => f.name === saved)) return saved;
    return db.facilities[0].name || "Medora Hospital";
  },

  setActiveFacility(name) {
    localStorage.setItem(this.ACTIVE_FACILITY_KEY, name);
  },

  logAudit(category, action, details, actor) {
    const db = this.get();
    const now = new Date().toISOString().replace("T", " ").slice(0, 16);
    db.auditLogs.unshift({
      id: this.uid("AUD"),
      timestamp: now,
      actor: actor || (window.Auth && Auth.getCurrentUser ? Auth.getCurrentUser().name : "HR Admin"),
      category,
      action,
      details
    });
    if (db.auditLogs.length > 200) db.auditLogs.length = 200;
    this.save();
  },

  // Minor-unit integer arithmetic (pesewas) to avoid floating-point errors
  toPesewas(amount) {
    return Math.round((Number(amount) || 0) * 100);
  },

  fromPesewas(pesewas) {
    return Math.round(pesewas) / 100;
  },

  formatGHS(amount) {
    const num = Number(amount) || 0;
    return `GHS ${num.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  },

  computeCompensation(compStructure, inputs, deductionConfig) {
    const comp = compStructure || {};
    const inp = inputs || {};
    const rawType = comp.type || "Monthly Salary + Bonus";
    const type = rawType === "Combination" ? "Combination Compensation" : rawType;

    const numChecks = [
      inp.baseSalary, inp.retainerAmount, inp.bonus, inp.otherEarnings,
      inp.hours, inp.patients, inp.consultations, inp.procedures,
      inp.eligibleRevenue, inp.deductions, comp.monthlySalary, comp.retainerAmount,
      comp.perHourRate, comp.perPatientRate, comp.perConsultationRate,
      comp.perProcedureRate, comp.revenueSharePct
    ];
    const invalidNegative = numChecks.some(v => v != null && v !== "" && (isNaN(Number(v)) || Number(v) < 0));

    const clampPos = (val) => Math.max(0, Number(val) || 0);
    const baseP = this.toPesewas(clampPos(inp.baseSalary != null ? inp.baseSalary : comp.monthlySalary));
    const retainerP = this.toPesewas(clampPos(inp.retainerAmount != null ? inp.retainerAmount : (comp.retainerAmount != null ? comp.retainerAmount : comp.monthlySalary)));
    const bonusP = this.toPesewas(clampPos(inp.bonus != null ? inp.bonus : comp.defaultBonus));
    const otherP = this.toPesewas(clampPos(inp.otherEarnings != null ? inp.otherEarnings : comp.otherEarnings));
    const hours = clampPos(inp.hours);
    const patients = clampPos(inp.patients);
    const consultations = clampPos(inp.consultations);
    const procedures = clampPos(inp.procedures);
    const eligibleRevenueP = this.toPesewas(clampPos(inp.eligibleRevenue));
    const sharePct = clampPos(inp.revenueSharePct != null ? inp.revenueSharePct : comp.revenueSharePct);

    const hourRate = clampPos(comp.perHourRate);
    const patientRate = clampPos(comp.perPatientRate);
    const consultRate = clampPos(comp.perConsultationRate);
    const procRate = clampPos(comp.perProcedureRate);

    const hourFeeP = Math.round(hours * this.toPesewas(hourRate));
    const patientFeeP = Math.round(patients * this.toPesewas(patientRate));
    const consultFeeP = Math.round(consultations * this.toPesewas(consultRate));
    const procFeeP = Math.round(procedures * this.toPesewas(procRate));
    const revShareP = Math.round((eligibleRevenueP * sharePct) / 100);

    let grossP = 0;
    const missingReasons = [];

    if (type === "Fixed Monthly Salary") {
      grossP = baseP + otherP;
      if (baseP <= 0) missingReasons.push("Missing Fixed Monthly Salary base amount");
    } else if (type === "Monthly Salary + Bonus") {
      grossP = baseP + bonusP + otherP;
      if (baseP <= 0) missingReasons.push("Missing Monthly Salary base amount");
    } else if (type === "Per-Patient Fee") {
      grossP = patientFeeP + bonusP + otherP;
      if (patientRate <= 0) missingReasons.push("Missing Per-Patient Fee rate");
      if (patients <= 0) missingReasons.push("Missing eligible patient count (0)");
    } else if (type === "Per-Hour Fee") {
      grossP = hourFeeP + bonusP + otherP;
      if (hourRate <= 0) missingReasons.push("Missing Per-Hour Fee rate");
      if (hours <= 0) missingReasons.push("Missing approved hours (0h)");
    } else if (type === "Per-Consultation Fee") {
      grossP = consultFeeP + bonusP + otherP;
      if (consultRate <= 0) missingReasons.push("Missing Per-Consultation Fee rate");
      if (consultations <= 0) missingReasons.push("Missing eligible consultation count (0)");
    } else if (type === "Per-Procedure Fee") {
      grossP = procFeeP + bonusP + otherP;
      if (procRate <= 0) missingReasons.push("Missing Per-Procedure Fee rate");
      if (procedures <= 0) missingReasons.push("Missing procedure count (0)");
    } else if (type === "Fixed Retainer") {
      grossP = retainerP + bonusP + otherP;
      if (retainerP <= 0) missingReasons.push("Missing Fixed Retainer fee");
    } else if (type === "Revenue Sharing") {
      grossP = revShareP + bonusP + otherP;
      if (sharePct <= 0) missingReasons.push("Missing Revenue Share percentage");
      if (eligibleRevenueP <= 0) missingReasons.push("Missing eligible revenue base (GHS 0.00)");
    } else if (type === "Combination Compensation") {
      grossP = baseP + hourFeeP + patientFeeP + consultFeeP + procFeeP + revShareP + bonusP + otherP;
      if (grossP <= 0) missingReasons.push("Missing active Combination Compensation components");
    } else {
      missingReasons.push(`Unsupported compensation model (${rawType})`);
    }

    let deductionsP = 0;
    if (inp.deductions != null && inp.customDeductions) {
      deductionsP = this.toPesewas(clampPos(inp.deductions));
    } else if (deductionConfig && deductionConfig.enableDemoDeductions) {
      const ratePct = clampPos(Number(deductionConfig.demoIncomeTaxPercent) || 0) + clampPos(Number(deductionConfig.demoSocialSecurityPercent) || 0);
      deductionsP = Math.round((grossP * ratePct) / 100);
    }

    const netP = Math.max(0, grossP - deductionsP);
    return {
      grossPay: this.fromPesewas(grossP),
      deductions: this.fromPesewas(deductionsP),
      netPay: this.fromPesewas(netP),
      needsReview: missingReasons.length > 0,
      missingReasons,
      invalidNegative
    };
  },

  computeDaysRemaining(deadlineStr) {
    if (!deadlineStr) return 999;
    const today = new Date(this.TODAY + "T00:00:00Z");
    const target = new Date(deadlineStr + "T00:00:00Z");
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  },

  computeLicenceStatus(lic) {
    const days = this.computeDaysRemaining(lic.actualRegulatoryDeadline);
    if (days < 0) return "Expired";
    if (lic.verificationStatus === "Verification Pending" || lic.syncStatus === "Sync Failed") return "Verification Pending";
    if (days <= 14) return "Renewal Due";
    if (days <= 60) return "Expiring Soon";
    return "Valid";
  },

  detectRosterConflicts(rosters, facility) {
    const db = this.get();
    const list = (rosters || db.rosters).filter(r => !facility || r.facility === facility);
    const conflicts = [];

    // Build O(M) lookup maps so conflict detection stays O(N + M) for 5,000+ staff
    const staffById = new Map();
    for (let i = 0; i < db.staffRecords.length; i++) {
      const s = db.staffRecords[i];
      staffById.set(s.id, s);
    }

    const licByStaff = new Map();
    for (let i = 0; i < db.licences.length; i++) {
      const l = db.licences[i];
      if (!licByStaff.has(l.staffId)) licByStaff.set(l.staffId, l);
    }

    const leavesByStaff = new Map();
    for (let i = 0; i < db.leaveRequests.length; i++) {
      const lv = db.leaveRequests[i];
      if (lv.status === "Approved") {
        let arr = leavesByStaff.get(lv.staffId);
        if (!arr) { arr = []; leavesByStaff.set(lv.staffId, arr); }
        arr.push(lv);
      }
    }

    const prefByStaff = new Map();
    const prefs = (db.schedulingConstraints && db.schedulingConstraints.tier3Preferences) || [];
    for (let i = 0; i < prefs.length; i++) {
      prefByStaff.set(prefs[i].staffId, prefs[i]);
    }

    const shiftHoursMap = new Map();
    const defs = db.shiftDefinitions || [];
    for (let i = 0; i < defs.length; i++) {
      shiftHoursMap.set(defs[i].name, defs[i]);
    }
    const defaultHours = {
      Morning: { startHour: 7, endHour: 15 },
      Evening: { startHour: 15, endHour: 23 },
      Night: { startHour: 23, endHour: 31 },
      General: { startHour: 8, endHour: 17 },
      "On-Call": { startHour: 0, endHour: 24 }
    };

    const byStaffDate = new Map();
    const byStaff = new Map();
    const minRestHours = (db.schedulingConstraints && db.schedulingConstraints.tier1Hard && db.schedulingConstraints.tier1Hard.minRestHoursBetweenShifts) || 11;

    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      const emp = staffById.get(r.staffId);
      const lic = licByStaff.get(r.staffId);
      const key = `${r.staffId}_${r.date}`;
      let dayArr = byStaffDate.get(key);
      if (!dayArr) { dayArr = []; byStaffDate.set(key, dayArr); }
      dayArr.push(r);

      let staffArr = byStaff.get(r.staffId);
      if (!staffArr) { staffArr = []; byStaff.set(r.staffId, staffArr); }
      staffArr.push(r);

      // Check expired licence (Tier 1 Hard Constraint)
      if (lic && this.computeLicenceStatus(lic) === "Expired") {
        conflicts.push({
          id: `CNF-LIC-${r.id}`,
          rosterId: r.id,
          facility: r.facility,
          department: r.department,
          staffId: r.staffId,
          employeeName: emp ? emp.fullName : r.staffId,
          date: r.date,
          shift: r.shift,
          conflictType: "Expired Regulatory Licence",
          constraintViolated: "Valid professional licence required.",
          severity: "Critical",
          resolutionStatus: "Unresolved"
        });
      }

      // Check approved leave overlap (Tier 1 Hard Constraint)
      const staffLeaves = leavesByStaff.get(r.staffId);
      if (staffLeaves) {
        for (let j = 0; j < staffLeaves.length; j++) {
          const lv = staffLeaves[j];
          if (r.date >= lv.startDate && r.date <= lv.endDate) {
            conflicts.push({
              id: `CNF-LV-${r.id}`,
              rosterId: r.id,
              facility: r.facility,
              department: r.department,
              staffId: r.staffId,
              employeeName: emp ? emp.fullName : r.staffId,
              date: r.date,
              shift: r.shift,
              conflictType: "Approved Leave Overlap",
              constraintViolated: "Cannot schedule during approved leave.",
              severity: "Critical",
              resolutionStatus: "Unresolved"
            });
            break;
          }
        }
      }

      // Check staff unavailability preference (Tier 3)
      const pref = prefByStaff.get(r.staffId);
      if (pref && pref.unavailableDates && pref.unavailableDates.includes(r.date)) {
        conflicts.push({
          id: `CNF-PREF-${r.id}`,
          rosterId: r.id,
          facility: r.facility,
          department: r.department,
          staffId: r.staffId,
          employeeName: emp ? emp.fullName : r.staffId,
          date: r.date,
          shift: r.shift,
          conflictType: "Staff Unavailable Date",
          constraintViolated: "Employee marked unavailable for this date.",
          severity: "Warning",
          resolutionStatus: "Unresolved"
        });
      }
    }

    // Check overlapping shifts on same day
    byStaffDate.forEach(items => {
      if (items.length > 1) {
        const first = items[0];
        const emp = staffById.get(first.staffId);
        conflicts.push({
          id: `CNF-OVL-${first.staffId}-${first.date}`,
          rosterId: first.id,
          facility: first.facility,
          department: first.department,
          staffId: first.staffId,
          employeeName: emp ? emp.fullName : first.staffId,
          date: first.date,
          shift: items.map(i => i.shift).join(" + "),
          conflictType: "Overlapping Shifts",
          constraintViolated: "Employee already has an overlapping shift on this date.",
          severity: "Critical",
          resolutionStatus: "Unresolved"
        });
      }
    });

    // Check insufficient rest between consecutive day shifts (e.g., Night -> Morning)
    byStaff.forEach((items, staffId) => {
      if (items.length < 2) return;
      items.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const emp = staffById.get(staffId);
      for (let i = 0; i < items.length - 1; i++) {
        const cur = items[i];
        const nxt = items[i + 1];
        if (cur.date === nxt.date) continue;
        const d1 = new Date(cur.date + "T00:00:00Z").getTime();
        const d2 = new Date(nxt.date + "T00:00:00Z").getTime();
        if (d2 - d1 === 86400000) {
          const h1 = shiftHoursMap.get(cur.shift) || defaultHours[cur.shift];
          const h2 = shiftHoursMap.get(nxt.shift) || defaultHours[nxt.shift];
          if (h1 && h2 && h1.endHour != null && h2.startHour != null) {
            const restHours = (24 - h1.endHour) + h2.startHour;
            if (restHours < minRestHours) {
              conflicts.push({
                id: `CNF-REST-${nxt.id}`,
                rosterId: nxt.id,
                facility: nxt.facility,
                department: nxt.department,
                staffId,
                employeeName: emp ? emp.fullName : staffId,
                date: nxt.date,
                shift: `${cur.shift} → ${nxt.shift}`,
                conflictType: `Insufficient Rest (${restHours}h < ${minRestHours}h)`,
                constraintViolated: `Minimum ${minRestHours}h rest between shifts not met.`,
                severity: "Critical",
                resolutionStatus: "Unresolved"
              });
            }
          }
        }
      }
    });

    return conflicts;
  },

  getActiveRenewalReminders(facility) {
    const db = this.get();
    const fac = facility || this.getActiveFacility();
    const sched = db.reminderSchedule || {};
    const staffIds = new Set(db.staffRecords.filter(s => s.facility === fac).map(s => s.id));
    const reminders = [];

    db.licences.filter(l => staffIds.has(l.staffId)).forEach(l => {
      const days = this.computeDaysRemaining(l.actualRegulatoryDeadline);
      const emp = db.staffRecords.find(s => s.id === l.staffId);
      let trigger = "";
      if (days <= 0 && sched.deadlineReached) trigger = "Deadline Reached";
      else if (days > 0 && days <= 7 && sched.days7) trigger = "7 Days Remaining";
      else if (days > 7 && days <= 30 && sched.days30) trigger = "30 Days Remaining";
      else if (days > 30 && days <= 60 && sched.days60) trigger = "60 Days Remaining";
      else if (days > 60 && days <= 90 && sched.days90) trigger = "90 Days Remaining";

      if (trigger) {
        reminders.push({
          licenceId: l.id,
          staffId: l.staffId,
          employeeName: emp ? emp.fullName : l.staffId,
          licenceNumber: l.licenceNumber,
          deadline: l.actualRegulatoryDeadline,
          daysRemaining: days,
          trigger
        });
      }
    });
    return reminders;
  },

  maskAccountNumber(num) {
    const s = String(num || "").trim();
    if (!s) return "—";
    if (s.length <= 4) return "••••";
    return "•".repeat(Math.max(4, s.length - 4)) + s.slice(-4);
  },

  isPaymentReady(emp) {
    if (!emp || !emp.paymentDetails) return { ready: false, reason: "Missing Payment Details" };
    const pd = emp.paymentDetails;
    if (pd.verificationStatus !== "Verified") return { ready: false, reason: `Payment ${pd.verificationStatus || "Unverified"}` };
    if (pd.method === "Bank Transfer" && (!pd.bankName || !pd.accountNumber || !pd.accountHolderName)) {
      return { ready: false, reason: "Incomplete Bank Account Details" };
    }
    if (pd.method === "Mobile Money" && (!pd.momoProvider || !pd.momoNumber || !pd.accountHolderName)) {
      return { ready: false, reason: "Incomplete Mobile Money Details" };
    }
    return { ready: true, reason: "Verified & Ready" };
  },

  getIndependentApprover(emp) {
    if (!emp) return null;
    const mgr = (emp.reportingManager || "").trim();
    if (!mgr) return null;
    if (mgr.toLowerCase() === (emp.fullName || "").trim().toLowerCase()) return null;
    return mgr;
  },

  getDashboardCounts(facility) {
    const db = this.get();
    const fac = facility || this.getActiveFacility();
    const staff = db.staffRecords.filter(s => s.facility === fac);
    const staffIds = new Set(staff.map(s => s.id));
    const licences = db.licences.filter(l => staffIds.has(l.staffId));

    const expiredLicences = licences.filter(l => this.computeLicenceStatus(l) === "Expired").length;
    const upcomingRenewals = licences.filter(l => {
      const st = this.computeLicenceStatus(l);
      return st === "Expiring Soon" || st === "Renewal Due" || st === "Verification Pending";
    }).length;

    const rosterConflicts = this.detectRosterConflicts(db.rosters, fac).length;
    const pendingLeaves = db.leaveRequests.filter(l => l.facility === fac && l.status === "Pending").length;
    const openExceptions = db.attendanceExceptions.filter(e => e.facility === fac && e.status === "Open").length;

    const runs = db.payrollRuns.filter(r => r.facility === fac);
    const activeRun = runs.find(r => r.status !== "Finalized") || runs[0] || null;

    return {
      activeStaff: staff.filter(s => s.status === "Active" || s.status === "On Probation").length,
      totalStaff: staff.length,
      expiredLicences,
      upcomingRenewals,
      pendingLicenceRenewals: expiredLicences + upcomingRenewals,
      rosterConflicts,
      pendingLeaves,
      openExceptions,
      activeRun
    };
  }
};

window.DataStore = DataStore;
