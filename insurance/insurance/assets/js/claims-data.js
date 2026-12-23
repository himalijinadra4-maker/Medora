/**
 * CLAIMS-DATA.JS — Centralized Data Source for Medora Insurance Claims Portal
 * Uses relative dates from today so all date range filters remain functional.
 */
const InsuranceData = {
  accounts: [
    {
      employeeId: "INS-1001",
      name: "Priya Nair",
      email: "priya.nair@medora.org",
      mobile: "+91 9820144510",
      role: "Insurance Officer",
      department: "Insurance Claims & TPA Desk",
      avatarInitials: "PN",
      demoPassword: "Medora@2026"
    },
    {
      employeeId: "INS-1002",
      name: "Arjun Mehta",
      email: "arjun.mehta@medora.org",
      mobile: "+91 9820199320",
      role: "Insurance Officer",
      department: "Insurance Claims & Billing",
      avatarInitials: "AM",
      demoPassword: "Claims@2026"
    }
  ],

  notifications: [
    { id: "N-01", title: "CLM-2026-0101 awaiting TPA pre-auth review", time: "12 mins ago", unread: true },
    { id: "N-02", title: "Star Health batch settlement advice received", time: "1 hour ago", unread: true },
    { id: "N-03", title: "CLM-2026-0109 marked Rejected — missing discharge summary", time: "3 hours ago", unread: false }
  ],

  getClaims() {
    const d = (offset) => Utils.getRelativeDateISO(offset);

    const base = [
      {
        claimId: "CLM-2026-0101",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        insuranceProvider: "Star Health Insurance",
        policyNumber: "SH-90441288",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-SH-778102",
        submittedDate: d(0),
        admissionDate: d(-3),
        dischargeDate: d(0),
        claimAmount: 145000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Pending",
        rejectionReason: "",
        updatedAt: d(0),
        statusHistory: [
          { status: "Pending", updatedDate: d(0), updatedBy: "Priya Nair (INS-1001)", remarks: "Cashless final bill & discharge summary uploaded to TPA." }
        ]
      },
      {
        claimId: "CLM-2026-0102",
        patientId: "PAT-8842",
        patientName: "Ananya Deshmukh",
        insuranceProvider: "HDFC ERGO Health",
        policyNumber: "HE-55102934",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-HE-441209",
        submittedDate: d(0),
        admissionDate: d(-4),
        dischargeDate: d(-1),
        claimAmount: 92500,
        approvedAmount: 88000,
        settledAmount: 0,
        status: "Approved",
        rejectionReason: "",
        updatedAt: d(0),
        statusHistory: [
          { status: "Pending", updatedDate: d(-1), updatedBy: "Priya Nair (INS-1001)", remarks: "Submitted for post-surgery cashless approval." },
          { status: "Approved", updatedDate: d(0), updatedBy: "HDFC ERGO TPA", remarks: "Approved ₹88,000 after non-medical consumables deduction." }
        ]
      },
      {
        claimId: "CLM-2026-0103",
        patientId: "PAT-8843",
        patientName: "Mohammed Irfan",
        insuranceProvider: "ICICI Lombard",
        policyNumber: "IL-33290112",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-IL-619044",
        submittedDate: d(-1),
        admissionDate: d(-6),
        dischargeDate: d(-2),
        claimAmount: 64000,
        approvedAmount: 61500,
        settledAmount: 61500,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(0),
        statusHistory: [
          { status: "Pending", updatedDate: d(-2), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Reimbursement dossier verified and submitted." },
          { status: "Approved", updatedDate: d(-1), updatedBy: "ICICI Lombard TPA", remarks: "Claim approved for ₹61,500." },
          { status: "Completed", updatedDate: d(0), updatedBy: "Medora Accounts", remarks: "NEFT settlement UTR-88291044 reconciled." }
        ]
      },
      {
        claimId: "CLM-2026-0104",
        patientId: "PAT-8844",
        patientName: "Kavita Krishnan",
        insuranceProvider: "Bajaj Allianz",
        policyNumber: "BA-77820145",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-BA-102938",
        submittedDate: d(-1),
        admissionDate: d(-5),
        dischargeDate: d(-1),
        claimAmount: 210000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Pending",
        rejectionReason: "",
        updatedAt: d(-1),
        statusHistory: [
          { status: "Pending", updatedDate: d(-1), updatedBy: "Priya Nair (INS-1001)", remarks: "Cardiac cath lab itemized invoice submitted." }
        ]
      },
      {
        claimId: "CLM-2026-0105",
        patientId: "PAT-8845",
        patientName: "Suresh Babu",
        insuranceProvider: "Niva Bupa Health",
        policyNumber: "NB-61209341",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-NB-550192",
        submittedDate: d(-2),
        admissionDate: d(-7),
        dischargeDate: d(-3),
        claimAmount: 48500,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Rejected",
        rejectionReason: "Pre-existing condition waiting period (24 months) not completed.",
        updatedAt: d(-1),
        statusHistory: [
          { status: "Pending", updatedDate: d(-2), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Submitted orthopedic consultation & IPD bills." },
          { status: "Rejected", updatedDate: d(-1), updatedBy: "Niva Bupa TPA", remarks: "Rejected under Policy Clause 4.1 waiting period." }
        ]
      },
      {
        claimId: "CLM-2026-0106",
        patientId: "PAT-8846",
        patientName: "Meera Joshi",
        insuranceProvider: "Care Health Insurance",
        policyNumber: "CH-44901277",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-CH-330184",
        submittedDate: d(-2),
        admissionDate: d(-5),
        dischargeDate: d(-2),
        claimAmount: 118000,
        approvedAmount: 112000,
        settledAmount: 112000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-1),
        statusHistory: [
          { status: "Pending", updatedDate: d(-2), updatedBy: "Priya Nair (INS-1001)", remarks: "Cashless claim initiated at discharge." },
          { status: "Approved", updatedDate: d(-1), updatedBy: "Care Health TPA", remarks: "Approved ₹1,12,000." },
          { status: "Completed", updatedDate: d(-1), updatedBy: "Medora Accounts", remarks: "Settlement credited to hospital account." }
        ]
      },
      {
        claimId: "CLM-2026-0107",
        patientId: "PAT-8847",
        patientName: "Vikramaditya Rao",
        insuranceProvider: "New India Assurance",
        policyNumber: "NI-10293847",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-NI-908172",
        submittedDate: d(-3),
        admissionDate: d(-8),
        dischargeDate: d(-3),
        claimAmount: 175000,
        approvedAmount: 162000,
        settledAmount: 0,
        status: "Approved",
        rejectionReason: "",
        updatedAt: d(-2),
        statusHistory: [
          { status: "Pending", updatedDate: d(-3), updatedBy: "Priya Nair (INS-1001)", remarks: "Laparoscopic surgery final bill uploaded." },
          { status: "Approved", updatedDate: d(-2), updatedBy: "New India TPA", remarks: "Approved ₹1,62,000; awaiting NEFT release." }
        ]
      },
      {
        claimId: "CLM-2026-0108",
        patientId: "PAT-8848",
        patientName: "Fatima Begum",
        insuranceProvider: "Star Health Insurance",
        policyNumber: "SH-90448811",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-SH-778349",
        submittedDate: d(-4),
        admissionDate: d(-9),
        dischargeDate: d(-5),
        claimAmount: 36500,
        approvedAmount: 34000,
        settledAmount: 34000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-2),
        statusHistory: [
          { status: "Pending", updatedDate: d(-4), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Reimbursement claim lodged." },
          { status: "Approved", updatedDate: d(-3), updatedBy: "Star Health TPA", remarks: "Approved ₹34,000." },
          { status: "Completed", updatedDate: d(-2), updatedBy: "Medora Accounts", remarks: "Settled and closed." }
        ]
      },
      {
        claimId: "CLM-2026-0109",
        patientId: "PAT-8849",
        patientName: "Deepak Kulkarni",
        insuranceProvider: "HDFC ERGO Health",
        policyNumber: "HE-55109921",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-HE-441880",
        submittedDate: d(-4),
        admissionDate: d(-7),
        dischargeDate: d(-4),
        claimAmount: 54000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Rejected",
        rejectionReason: "Signed discharge summary and indoor case papers not attached.",
        updatedAt: d(-3),
        statusHistory: [
          { status: "Pending", updatedDate: d(-4), updatedBy: "Priya Nair (INS-1001)", remarks: "Initial claim packet submitted." },
          { status: "Rejected", updatedDate: d(-3), updatedBy: "HDFC ERGO TPA", remarks: "Rejected due to incomplete clinical documentation." }
        ]
      },
      {
        claimId: "CLM-2026-0110",
        patientId: "PAT-8850",
        patientName: "Lakshmi Narayanan",
        insuranceProvider: "ICICI Lombard",
        policyNumber: "IL-33294455",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-IL-619221",
        submittedDate: d(-5),
        admissionDate: d(-10),
        dischargeDate: d(-5),
        claimAmount: 132000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Pending",
        rejectionReason: "",
        updatedAt: d(-4),
        statusHistory: [
          { status: "Pending", updatedDate: d(-5), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Awaiting TPA medical adjudicator query response." }
        ]
      },
      {
        claimId: "CLM-2026-0111",
        patientId: "PAT-8851",
        patientName: "Rohan Chatterjee",
        insuranceProvider: "Bajaj Allianz",
        policyNumber: "BA-77829012",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-BA-103310",
        submittedDate: d(-6),
        admissionDate: d(-11),
        dischargeDate: d(-6),
        claimAmount: 89000,
        approvedAmount: 85000,
        settledAmount: 85000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-4),
        statusHistory: [
          { status: "Pending", updatedDate: d(-6), updatedBy: "Priya Nair (INS-1001)", remarks: "Submitted for cashless approval." },
          { status: "Approved", updatedDate: d(-5), updatedBy: "Bajaj Allianz TPA", remarks: "Approved ₹85,000." },
          { status: "Completed", updatedDate: d(-4), updatedBy: "Medora Accounts", remarks: "Settled via NEFT." }
        ]
      },
      {
        claimId: "CLM-2026-0112",
        patientId: "PAT-8852",
        patientName: "Sneha Patel",
        insuranceProvider: "Care Health Insurance",
        policyNumber: "CH-44908833",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-CH-330992",
        submittedDate: d(-6),
        admissionDate: d(-12),
        dischargeDate: d(-7),
        claimAmount: 42000,
        approvedAmount: 39500,
        settledAmount: 0,
        status: "Approved",
        rejectionReason: "",
        updatedAt: d(-5),
        statusHistory: [
          { status: "Pending", updatedDate: d(-6), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Reimbursement bills submitted." },
          { status: "Approved", updatedDate: d(-5), updatedBy: "Care Health TPA", remarks: "Approved ₹39,500." }
        ]
      },
      {
        claimId: "CLM-2026-0113",
        patientId: "PAT-8853",
        patientName: "Gaurav Malhotra",
        insuranceProvider: "Niva Bupa Health",
        policyNumber: "NB-61204400",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-NB-550410",
        submittedDate: d(-8),
        admissionDate: d(-13),
        dischargeDate: d(-8),
        claimAmount: 245000,
        approvedAmount: 230000,
        settledAmount: 230000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-6),
        statusHistory: [
          { status: "Pending", updatedDate: d(-8), updatedBy: "Priya Nair (INS-1001)", remarks: "Joint replacement cashless claim submitted." },
          { status: "Approved", updatedDate: d(-7), updatedBy: "Niva Bupa TPA", remarks: "Approved ₹2,30,000." },
          { status: "Completed", updatedDate: d(-6), updatedBy: "Medora Accounts", remarks: "Full settlement received." }
        ]
      },
      {
        claimId: "CLM-2026-0114",
        patientId: "PAT-8854",
        patientName: "Nandini Iyer",
        insuranceProvider: "Star Health Insurance",
        policyNumber: "SH-90441990",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-SH-778901",
        submittedDate: d(-9),
        admissionDate: d(-14),
        dischargeDate: d(-9),
        claimAmount: 76000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Pending",
        rejectionReason: "",
        updatedAt: d(-8),
        statusHistory: [
          { status: "Pending", updatedDate: d(-9), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Pending TPA verification of room rent capping." }
        ]
      },
      {
        claimId: "CLM-2026-0115",
        patientId: "PAT-8855",
        patientName: "Harishankar Verma",
        insuranceProvider: "New India Assurance",
        policyNumber: "NI-10297711",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-NI-908550",
        submittedDate: d(-10),
        admissionDate: d(-16),
        dischargeDate: d(-11),
        claimAmount: 58000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Rejected",
        rejectionReason: "Policy lapsed prior to date of admission.",
        updatedAt: d(-8),
        statusHistory: [
          { status: "Pending", updatedDate: d(-10), updatedBy: "Priya Nair (INS-1001)", remarks: "Reimbursement claim received." },
          { status: "Rejected", updatedDate: d(-8), updatedBy: "New India TPA", remarks: "Policy inactive on admission date." }
        ]
      },
      {
        claimId: "CLM-2026-0116",
        patientId: "PAT-8856",
        patientName: "Pooja Hegde",
        insuranceProvider: "HDFC ERGO Health",
        policyNumber: "HE-55103456",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-HE-442100",
        submittedDate: d(-11),
        admissionDate: d(-15),
        dischargeDate: d(-11),
        claimAmount: 105000,
        approvedAmount: 98000,
        settledAmount: 98000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-9),
        statusHistory: [
          { status: "Pending", updatedDate: d(-11), updatedBy: "Priya Nair (INS-1001)", remarks: "Cashless claim submitted." },
          { status: "Approved", updatedDate: d(-10), updatedBy: "HDFC ERGO TPA", remarks: "Approved ₹98,000." },
          { status: "Completed", updatedDate: d(-9), updatedBy: "Medora Accounts", remarks: "Settled and reconciled." }
        ]
      },
      {
        claimId: "CLM-2026-0117",
        patientId: "PAT-8857",
        patientName: "Siddharth Menon",
        insuranceProvider: "ICICI Lombard",
        policyNumber: "IL-33298800",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-IL-619811",
        submittedDate: d(-12),
        admissionDate: d(-17),
        dischargeDate: d(-12),
        claimAmount: 164000,
        approvedAmount: 155000,
        settledAmount: 0,
        status: "Approved",
        rejectionReason: "",
        updatedAt: d(-10),
        statusHistory: [
          { status: "Pending", updatedDate: d(-12), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Neurology IPD bill submitted." },
          { status: "Approved", updatedDate: d(-10), updatedBy: "ICICI Lombard TPA", remarks: "Approved ₹1,55,000; settlement scheduled." }
        ]
      },
      {
        claimId: "CLM-2026-0118",
        patientId: "PAT-8858",
        patientName: "Asha Bhosale",
        insuranceProvider: "Bajaj Allianz",
        policyNumber: "BA-77821122",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-BA-103988",
        submittedDate: d(-14),
        admissionDate: d(-19),
        dischargeDate: d(-15),
        claimAmount: 31000,
        approvedAmount: 29500,
        settledAmount: 29500,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-11),
        statusHistory: [
          { status: "Pending", updatedDate: d(-14), updatedBy: "Priya Nair (INS-1001)", remarks: "Daycare procedure claim submitted." },
          { status: "Approved", updatedDate: d(-13), updatedBy: "Bajaj Allianz TPA", remarks: "Approved ₹29,500." },
          { status: "Completed", updatedDate: d(-11), updatedBy: "Medora Accounts", remarks: "Settlement completed." }
        ]
      },
      {
        claimId: "CLM-2026-0119",
        patientId: "PAT-8859",
        patientName: "Manoj Tiwari",
        insuranceProvider: "Care Health Insurance",
        policyNumber: "CH-44905511",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-CH-331400",
        submittedDate: d(-15),
        admissionDate: d(-20),
        dischargeDate: d(-15),
        claimAmount: 82000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Pending",
        rejectionReason: "",
        updatedAt: d(-14),
        statusHistory: [
          { status: "Pending", updatedDate: d(-15), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Submitted for cashless review." }
        ]
      },
      {
        claimId: "CLM-2026-0120",
        patientId: "PAT-8860",
        patientName: "Divya Krishnan",
        insuranceProvider: "Niva Bupa Health",
        policyNumber: "NB-61207788",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-NB-550991",
        submittedDate: d(-16),
        admissionDate: d(-21),
        dischargeDate: d(-16),
        claimAmount: 195000,
        approvedAmount: 184000,
        settledAmount: 184000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-13),
        statusHistory: [
          { status: "Pending", updatedDate: d(-16), updatedBy: "Priya Nair (INS-1001)", remarks: "Oncology IPD claim uploaded." },
          { status: "Approved", updatedDate: d(-15), updatedBy: "Niva Bupa TPA", remarks: "Approved ₹1,84,000." },
          { status: "Completed", updatedDate: d(-13), updatedBy: "Medora Accounts", remarks: "Settled via RTGS." }
        ]
      },
      {
        claimId: "CLM-2026-0121",
        patientId: "PAT-8861",
        patientName: "Nikhil Kamath",
        insuranceProvider: "Star Health Insurance",
        policyNumber: "SH-90446622",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-SH-779120",
        submittedDate: d(-18),
        admissionDate: d(-24),
        dischargeDate: d(-19),
        claimAmount: 47000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Rejected",
        rejectionReason: "Hospitalization primarily for diagnostic evaluation only.",
        updatedAt: d(-16),
        statusHistory: [
          { status: "Pending", updatedDate: d(-18), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Reimbursement packet submitted." },
          { status: "Rejected", updatedDate: d(-16), updatedBy: "Star Health TPA", remarks: "Excluded under diagnostic-only hospitalization clause." }
        ]
      },
      {
        claimId: "CLM-2026-0122",
        patientId: "PAT-8862",
        patientName: "Shruti Haasan",
        insuranceProvider: "HDFC ERGO Health",
        policyNumber: "HE-55107744",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-HE-442900",
        submittedDate: d(-19),
        admissionDate: d(-23),
        dischargeDate: d(-19),
        claimAmount: 128000,
        approvedAmount: 121000,
        settledAmount: 121000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-17),
        statusHistory: [
          { status: "Pending", updatedDate: d(-19), updatedBy: "Priya Nair (INS-1001)", remarks: "Final bill submitted." },
          { status: "Approved", updatedDate: d(-18), updatedBy: "HDFC ERGO TPA", remarks: "Approved ₹1,21,000." },
          { status: "Completed", updatedDate: d(-17), updatedBy: "Medora Accounts", remarks: "Settled." }
        ]
      },
      {
        claimId: "CLM-2026-0123",
        patientId: "PAT-8863",
        patientName: "Prakash Raj",
        insuranceProvider: "New India Assurance",
        policyNumber: "NI-10293300",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-NI-908901",
        submittedDate: d(-21),
        admissionDate: d(-26),
        dischargeDate: d(-21),
        claimAmount: 152000,
        approvedAmount: 145000,
        settledAmount: 0,
        status: "Approved",
        rejectionReason: "",
        updatedAt: d(-19),
        statusHistory: [
          { status: "Pending", updatedDate: d(-21), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Submitted for surgical package approval." },
          { status: "Approved", updatedDate: d(-19), updatedBy: "New India TPA", remarks: "Approved ₹1,45,000." }
        ]
      },
      {
        claimId: "CLM-2026-0124",
        patientId: "PAT-8864",
        patientName: "Geeta Phogat",
        insuranceProvider: "ICICI Lombard",
        policyNumber: "IL-33291144",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-IL-620015",
        submittedDate: d(-22),
        admissionDate: d(-27),
        dischargeDate: d(-22),
        claimAmount: 96000,
        approvedAmount: 92000,
        settledAmount: 92000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-20),
        statusHistory: [
          { status: "Pending", updatedDate: d(-22), updatedBy: "Priya Nair (INS-1001)", remarks: "Sports injury arthroscopy claim." },
          { status: "Approved", updatedDate: d(-21), updatedBy: "ICICI Lombard TPA", remarks: "Approved ₹92,000." },
          { status: "Completed", updatedDate: d(-20), updatedBy: "Medora Accounts", remarks: "Settlement credited." }
        ]
      },
      {
        claimId: "CLM-2026-0125",
        patientId: "PAT-8865",
        patientName: "Tarun Gill",
        insuranceProvider: "Bajaj Allianz",
        policyNumber: "BA-77824499",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-BA-104210",
        submittedDate: d(-24),
        admissionDate: d(-29),
        dischargeDate: d(-25),
        claimAmount: 38000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Pending",
        rejectionReason: "",
        updatedAt: d(-23),
        statusHistory: [
          { status: "Pending", updatedDate: d(-24), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Reimbursement claim under TPA scrutiny." }
        ]
      },
      {
        claimId: "CLM-2026-0126",
        patientId: "PAT-8866",
        patientName: "Rekha Sen",
        insuranceProvider: "Care Health Insurance",
        policyNumber: "CH-44902211",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-CH-331990",
        submittedDate: d(-26),
        admissionDate: d(-31),
        dischargeDate: d(-26),
        claimAmount: 112000,
        approvedAmount: 106000,
        settledAmount: 106000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-24),
        statusHistory: [
          { status: "Pending", updatedDate: d(-26), updatedBy: "Priya Nair (INS-1001)", remarks: "Submitted for cashless settlement." },
          { status: "Approved", updatedDate: d(-25), updatedBy: "Care Health TPA", remarks: "Approved ₹1,06,000." },
          { status: "Completed", updatedDate: d(-24), updatedBy: "Medora Accounts", remarks: "Settled." }
        ]
      },
      {
        claimId: "CLM-2026-0127",
        patientId: "PAT-8867",
        patientName: "Kiran Mazumdar",
        insuranceProvider: "Niva Bupa Health",
        policyNumber: "NB-61209901",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-NB-551200",
        submittedDate: d(-28),
        admissionDate: d(-33),
        dischargeDate: d(-28),
        claimAmount: 275000,
        approvedAmount: 260000,
        settledAmount: 260000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-25),
        statusHistory: [
          { status: "Pending", updatedDate: d(-28), updatedBy: "Priya Nair (INS-1001)", remarks: "ICU & ventilator care claim submitted." },
          { status: "Approved", updatedDate: d(-27), updatedBy: "Niva Bupa TPA", remarks: "Approved ₹2,60,000." },
          { status: "Completed", updatedDate: d(-25), updatedBy: "Medora Accounts", remarks: "Settled via NEFT." }
        ]
      },
      {
        claimId: "CLM-2026-0128",
        patientId: "PAT-8868",
        patientName: "Vivek Oberoi",
        insuranceProvider: "Star Health Insurance",
        policyNumber: "SH-90443377",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-SH-779880",
        submittedDate: d(-32),
        admissionDate: d(-37),
        dischargeDate: d(-33),
        claimAmount: 61000,
        approvedAmount: 0,
        settledAmount: 0,
        status: "Rejected",
        rejectionReason: "Claim submitted beyond 30-day post-discharge submission window.",
        updatedAt: d(-30),
        statusHistory: [
          { status: "Pending", updatedDate: d(-32), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Late reimbursement dossier submitted." },
          { status: "Rejected", updatedDate: d(-30), updatedBy: "Star Health TPA", remarks: "Rejected due to delayed submission." }
        ]
      },
      {
        claimId: "CLM-2026-0129",
        patientId: "PAT-8869",
        patientName: "Pallavi Joshi",
        insuranceProvider: "HDFC ERGO Health",
        policyNumber: "HE-55101188",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-HE-443500",
        submittedDate: d(-35),
        admissionDate: d(-40),
        dischargeDate: d(-35),
        claimAmount: 138000,
        approvedAmount: 130000,
        settledAmount: 130000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-33),
        statusHistory: [
          { status: "Pending", updatedDate: d(-35), updatedBy: "Priya Nair (INS-1001)", remarks: "Submitted for cashless approval." },
          { status: "Approved", updatedDate: d(-34), updatedBy: "HDFC ERGO TPA", remarks: "Approved ₹1,30,000." },
          { status: "Completed", updatedDate: d(-33), updatedBy: "Medora Accounts", remarks: "Settled." }
        ]
      },
      {
        claimId: "CLM-2026-0130",
        patientId: "PAT-8870",
        patientName: "Sandeep Reddy",
        insuranceProvider: "ICICI Lombard",
        policyNumber: "IL-33297766",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-IL-620890",
        submittedDate: d(-38),
        admissionDate: d(-43),
        dischargeDate: d(-38),
        claimAmount: 84000,
        approvedAmount: 79000,
        settledAmount: 0,
        status: "Approved",
        rejectionReason: "",
        updatedAt: d(-36),
        statusHistory: [
          { status: "Pending", updatedDate: d(-38), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Cashless claim submitted." },
          { status: "Approved", updatedDate: d(-36), updatedBy: "ICICI Lombard TPA", remarks: "Approved ₹79,000." }
        ]
      },
      {
        claimId: "CLM-2026-0131",
        patientId: "PAT-8871",
        patientName: "Meenakshi Sundaram",
        insuranceProvider: "New India Assurance",
        policyNumber: "NI-10296644",
        claimType: "Reimbursement",
        claimReferenceNumber: "TPA-NI-909310",
        submittedDate: d(-42),
        admissionDate: d(-47),
        dischargeDate: d(-43),
        claimAmount: 53000,
        approvedAmount: 50000,
        settledAmount: 50000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-40),
        statusHistory: [
          { status: "Pending", updatedDate: d(-42), updatedBy: "Priya Nair (INS-1001)", remarks: "Reimbursement bills submitted." },
          { status: "Approved", updatedDate: d(-41), updatedBy: "New India TPA", remarks: "Approved ₹50,000." },
          { status: "Completed", updatedDate: d(-40), updatedBy: "Medora Accounts", remarks: "Settled." }
        ]
      },
      {
        claimId: "CLM-2026-0132",
        patientId: "PAT-8872",
        patientName: "Arvind Swamy",
        insuranceProvider: "Bajaj Allianz",
        policyNumber: "BA-77829900",
        claimType: "Cashless",
        claimReferenceNumber: "TPA-BA-104999",
        submittedDate: d(-45),
        admissionDate: d(-50),
        dischargeDate: d(-45),
        claimAmount: 119000,
        approvedAmount: 114000,
        settledAmount: 114000,
        status: "Completed",
        rejectionReason: "",
        updatedAt: d(-43),
        statusHistory: [
          { status: "Pending", updatedDate: d(-45), updatedBy: "Arjun Mehta (INS-1002)", remarks: "Cashless claim submitted." },
          { status: "Approved", updatedDate: d(-44), updatedBy: "Bajaj Allianz TPA", remarks: "Approved ₹1,14,000." },
          { status: "Completed", updatedDate: d(-43), updatedBy: "Medora Accounts", remarks: "Settled and closed." }
        ]
      }
    ];

    // Merge submitted claims from ClaimCreationData (INS-P1-009 / INS-P1-010)
    if (typeof ClaimCreationData !== "undefined") {
      const created = ClaimCreationData.getCreatedClaims().filter(
        c => c.creationStatus === "Generated" && c.submissionStatus === "Submitted"
      );
      created.forEach(c => {
        const proc = c.insurerProcessingStatus || "Submitted";
        let dashStatus = "Pending";
        if (proc === "Approved" || proc === "Partially Approved") dashStatus = "Approved";
        else if (proc === "Rejected") dashStatus = "Rejected";
        else if (proc === "Paid") dashStatus = "Completed";

        base.unshift({
          claimId: c.claimId,
          patientId: c.patientId,
          patientName: c.patientName,
          insuranceProvider: c.insuranceProvider,
          policyNumber: c.policyId,
          claimType: c.claimType,
          claimReferenceNumber: c.insurerClaimReference || c.submissionId,
          submittedDate: c.submittedAt || d(0),
          admissionDate: c.admissionDate,
          dischargeDate: c.dischargeDate,
          claimAmount: c.proposedClaimAmount,
          approvedAmount: c.approvedAmount || 0,
          settledAmount: c.reportedPaidAmount || 0,
          status: dashStatus,
          rejectionReason: c.rejectionReason || "",
          updatedAt: c.updatedAt || d(0),
          statusHistory: (c.claimHistory || []).map(h => ({
            status: h.status || dashStatus,
            updatedDate: c.updatedAt || d(0),
            updatedBy: h.updatedBy || h.by || "Insurance Officer",
            remarks: h.remarks || h.event || ""
          }))
        });
      });
    }

    return base;
  }
};
