/**
 * DATA.JS — Identity Steward Portal Mock Data, Detection & Scoring (IDS-P1-002 to IDS-P1-004)
 */

window.IdentityData = (() => {
  // Unified Patient Directory
  const patients = [
    {
      id: "PT-10945",
      fullName: "Liam Chen",
      dob: "1995-07-09",
      gender: "Male",
      mobile: "(555) 310-6582",
      email: "liam.chen@example.org",
      address: "214 Birchwood Ave, Springfield",
      nationalIdType: "National Health ID",
      nationalIdRaw: "NHID-8841-9032",
      nationalIdMasked: "***-**-9032",
      registrationDate: "2026-12-15",
      recordStatus: "Active",
      mergedIntoMasterId: null,
      linkedRecords: { appointments: 1, medicalHistory: 1, prescriptions: 0, labReports: 1, admissions: 0, billing: 1, insurance: 1, consents: 1, documents: 1, affiliations: 1 },
      supportingDocRef: "DOC-2026-4410 (Intake Form)",
      supportingInfo: {
        fullName: "Liam Chen",
        dob: "1995-07-09",
        mobile: "(555) 310-6582",
        address: "214 Birchwood Ave, Springfield"
      },
      simulatedNidResult: "Verification Unavailable",
      identityStatus: "Pending Verification",
      verificationReason: "Missing Government Photo ID",
      requestedBy: "Walk-In Registration (Staff #104)",
      requestedDate: "2026-12-15",
      priority: "High",
      inVerificationQueue: true,
      verificationHistory: [
        {
          dateTime: "2026-12-15 08:50",
          verifiedBy: "System Intake",
          previousStatus: "Unverified",
          updatedStatus: "Pending Verification",
          notes: "Registered during walk-in visit without photo identification."
        }
      ]
    },
    {
      id: "PT-10922",
      fullName: "Fatima Zahra",
      dob: "1987-03-12",
      gender: "Female",
      mobile: "(555) 774-2091",
      email: "fatima.zahra@example.org",
      address: "502 Elm Street, Apt 2C",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-5520-1184",
      nationalIdMasked: "***-**-1184",
      registrationDate: "2026-12-14",
      supportingDocRef: "DOC-2026-4398 (Referral Letter)",
      supportingInfo: {
        fullName: "Fatima Zahra",
        dob: "1987-03-22",
        mobile: "(555) 774-2091",
        address: "502 Elm Street, Apt 2C"
      },
      simulatedNidResult: "Information Mismatch",
      identityStatus: "Pending Verification",
      verificationReason: "Date of Birth Mismatch on Record",
      requestedBy: "Referral Desk (Staff #209)",
      requestedDate: "2026-12-14",
      priority: "High",
      inVerificationQueue: true,
      verificationHistory: [
        {
          dateTime: "2026-12-14 14:20",
          verifiedBy: "Referral Desk",
          previousStatus: "Unverified",
          updatedStatus: "Pending Verification",
          notes: "Referral form lists 1987-03-22 while registered profile shows 1987-03-12."
        }
      ]
    },
    {
      id: "PT-10877",
      fullName: "Robert Miller",
      dob: "1961-12-01",
      gender: "Male",
      mobile: "(555) 908-3345",
      email: "r.miller@example.org",
      address: "91 Willow Creek Rd, Springfield",
      nationalIdType: "Driver's License",
      nationalIdRaw: "DL-7731-6620",
      nationalIdMasked: "***-**-6620",
      registrationDate: "2026-12-13",
      supportingDocRef: "DOC-2026-4361 (Signed Consent)",
      supportingInfo: {
        fullName: "Robert Miller",
        dob: "1961-12-01",
        mobile: "(555) 908-3345",
        address: "91 Willow Creek Rd, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "More Information Required",
      verificationReason: "Unverified Contact Phone Number",
      requestedBy: "Outpatient Desk (Staff #152)",
      requestedDate: "2026-12-13",
      priority: "Medium",
      inVerificationQueue: true,
      verificationHistory: [
        {
          dateTime: "2026-12-13 11:05",
          verifiedBy: "Alex Morgan (IDS-2048)",
          previousStatus: "Pending Verification",
          updatedStatus: "More Information Required",
          notes: "SMS verification failed twice; requested alternate phone confirmation."
        }
      ]
    },
    {
      id: "PT-10810",
      fullName: "Clara Jensen",
      dob: "1979-09-30",
      gender: "Female",
      mobile: "(555) 512-9043",
      email: "clara.jensen@example.org",
      address: "330 Summit Ave, Springfield",
      nationalIdType: "Passport",
      nationalIdRaw: "PSP-3309-4412",
      nationalIdMasked: "***-**-4412",
      registrationDate: "2026-12-12",
      supportingDocRef: "DOC-2026-4312 (Utility Bill & Passport)",
      supportingInfo: {
        fullName: "Clara Jensen",
        dob: "1979-09-30",
        mobile: "(555) 512-9043",
        address: "330 Summit Ave, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Pending Verification",
      verificationReason: "Address Change Confirmation",
      requestedBy: "Patient Services (Staff #188)",
      requestedDate: "2026-12-12",
      priority: "Low",
      inVerificationQueue: true,
      verificationHistory: [
        {
          dateTime: "2026-12-12 16:40",
          verifiedBy: "Patient Services",
          previousStatus: "Verified",
          updatedStatus: "Pending Verification",
          notes: "Patient submitted updated proof of residence for verification."
        }
      ]
    },
    {
      id: "PT-10428",
      fullName: "Eleanor Vance",
      dob: "1974-05-18",
      gender: "Female",
      mobile: "(555) 234-8910",
      email: "eleanor.vance@example.org",
      address: "412 Oakwood Ave, Springfield",
      nationalIdType: "National Health ID",
      nationalIdRaw: "NHID-4410-7781",
      nationalIdMasked: "***-**-7781",
      registrationDate: "2025-04-10",
      supportingDocRef: "DOC-2026-4105 (Photo ID)",
      supportingInfo: {
        fullName: "Eleanor Vance",
        dob: "1974-05-18",
        mobile: "(555) 234-8910",
        address: "412 Oakwood Ave, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Pending Verification",
      verificationReason: "Duplicate Profile Identity Check",
      requestedBy: "Registration Desk (Staff #118)",
      requestedDate: "2026-12-15",
      priority: "High",
      inVerificationQueue: true,
      verificationHistory: []
    },
    {
      id: "PT-10891",
      fullName: "Eleanor M. Vance",
      dob: "1974-05-18",
      gender: "Female",
      mobile: "(555) 234-8910",
      email: "eleanor.vance@example.org",
      address: "412 Oakwood Ave, Springfield",
      nationalIdType: "National Health ID",
      nationalIdRaw: "NHID-4410-7781",
      nationalIdMasked: "***-**-7781",
      registrationDate: "2026-12-14",
      supportingDocRef: "DOC-2026-4402 (Emergency Intake)",
      supportingInfo: {
        fullName: "Eleanor M. Vance",
        dob: "1974-05-18",
        mobile: "(555) 234-8910",
        address: "412 Oakwood Ave, Springfield"
      },
      simulatedNidResult: "Invalid ID",
      identityStatus: "Information Mismatch",
      verificationReason: "Secondary Duplicate Record",
      requestedBy: "Emergency Intake (Staff #109)",
      requestedDate: "2026-12-14",
      priority: "High",
      inVerificationQueue: true,
      verificationHistory: [
        {
          dateTime: "2026-12-14 19:15",
          verifiedBy: "Alex Morgan (IDS-2048)",
          previousStatus: "Pending Verification",
          updatedStatus: "Information Mismatch",
          notes: "Middle initial and intake ID format require confirmation."
        }
      ]
    },
    {
      id: "PT-10512",
      fullName: "Marcus Bennett",
      dob: "1982-11-03",
      gender: "Male",
      mobile: "(555) 891-4420",
      email: "m.bennett@example.org",
      address: "88 Cedar Lane, Springfield",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-6612-9014",
      nationalIdMasked: "***-**-9014",
      registrationDate: "2025-09-21",
      supportingDocRef: "DOC-2025-9910 (ID Card)",
      supportingInfo: {
        fullName: "Marcus Bennett",
        dob: "1982-11-03",
        mobile: "(555) 891-4420",
        address: "88 Cedar Lane, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Verified",
      verificationReason: "Verified at Intake",
      requestedBy: "Registration Desk",
      requestedDate: "2025-09-21",
      priority: "Low",
      inVerificationQueue: false,
      verificationHistory: []
    },
    {
      id: "PT-10704",
      fullName: "M. Bennett",
      dob: "1982-11-03",
      gender: "Male",
      mobile: "(555) 891-4420",
      email: "",
      address: "88 Cedar Ln, Springfield",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-6612-9014",
      nationalIdMasked: "***-**-9014",
      registrationDate: "2026-12-14",
      supportingDocRef: "DOC-2026-4390 (ER Intake)",
      supportingInfo: {
        fullName: "M. Bennett",
        dob: "1982-11-03",
        mobile: "(555) 891-4420",
        address: "88 Cedar Ln, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Pending Verification",
      verificationReason: "Duplicate Profile Check",
      requestedBy: "Emergency Registration",
      requestedDate: "2026-12-14",
      priority: "High",
      inVerificationQueue: false,
      verificationHistory: []
    },
    {
      id: "PT-10639",
      fullName: "Priya Nair",
      dob: "1990-02-27",
      gender: "Female",
      mobile: "(555) 419-7731",
      email: "priya.nair@example.org",
      address: "190 Maple Court, Apt 4B",
      nationalIdType: "Passport",
      nationalIdRaw: "PSP-7712-5501",
      nationalIdMasked: "***-**-5501",
      registrationDate: "2024-11-05",
      supportingDocRef: "DOC-2024-1180",
      supportingInfo: {
        fullName: "Priya Nair",
        dob: "1990-02-27",
        mobile: "(555) 419-7731",
        address: "190 Maple Court, Apt 4B"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Verified",
      verificationReason: "Verified",
      requestedBy: "Outpatient Clinic",
      requestedDate: "2024-11-05",
      priority: "Low",
      inVerificationQueue: false,
      verificationHistory: []
    },
    {
      id: "PT-10912",
      fullName: "priya s. nair",
      dob: "1990-02-27",
      gender: "Female",
      mobile: "(555) 419-7731",
      email: "PRIYA.NAIR@EXAMPLE.ORG",
      address: "190 Maple Court, Apt 4B",
      nationalIdType: "Passport",
      nationalIdRaw: "",
      nationalIdMasked: "Not Provided",
      registrationDate: "2026-12-13",
      supportingDocRef: "DOC-2026-4355",
      supportingInfo: {
        fullName: "Priya S. Nair",
        dob: "1990-02-27",
        mobile: "(555) 419-7731",
        address: "190 Maple Court, Apt 4B"
      },
      simulatedNidResult: "Verification Unavailable",
      identityStatus: "Pending Verification",
      verificationReason: "Outpatient Duplicate Check",
      requestedBy: "Outpatient Intake",
      requestedDate: "2026-12-13",
      priority: "Medium",
      inVerificationQueue: false,
      verificationHistory: []
    },
    {
      id: "PT-10388",
      fullName: "David Kowalski",
      dob: "1968-08-14",
      gender: "Male",
      mobile: "(555) 602-1194",
      email: "d.kowalski@example.org",
      address: "715 Pine Street, Springfield",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-2290-3318",
      nationalIdMasked: "***-**-3318",
      registrationDate: "2024-06-12",
      supportingDocRef: "DOC-2026-3990 (Verified ID)",
      supportingInfo: {
        fullName: "David Kowalski",
        dob: "1968-08-14",
        mobile: "(555) 602-1194",
        address: "715 Pine Street, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Verified",
      verificationReason: "Routine Identity Check",
      requestedBy: "Medical Records (Staff #204)",
      requestedDate: "2026-12-11",
      priority: "Low",
      inVerificationQueue: false,
      verificationHistory: [
        {
          dateTime: "2026-12-11 15:30",
          verifiedBy: "Alex Morgan (IDS-2048)",
          previousStatus: "Pending Verification",
          updatedStatus: "Verified",
          notes: "All identity fields and National ID confirmed."
        }
      ]
    },
    {
      id: "PT-10402",
      fullName: "Dave Kowalski",
      dob: "1968-08-14",
      gender: "Male",
      mobile: "(555) 602-9901",
      email: "dave.k@example.org",
      address: "715 Pine Street, Springfield",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-2290-8840",
      nationalIdMasked: "***-**-8840",
      registrationDate: "2025-01-19",
      supportingDocRef: "DOC-2025-1002",
      supportingInfo: {
        fullName: "Dave Kowalski",
        dob: "1968-08-14",
        mobile: "(555) 602-9901",
        address: "715 Pine Street, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Verified",
      verificationReason: "Verified",
      requestedBy: "Medical Records",
      requestedDate: "2025-01-19",
      priority: "Low",
      inVerificationQueue: false,
      verificationHistory: []
    },
    {
      id: "PT-10755",
      fullName: "Arthur Pendelton",
      dob: "1976-04-11",
      gender: "Male",
      mobile: "(555) 441-8820",
      email: "a.pendelton@example.org",
      address: "640 Oak Ridge Dr, Springfield",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-9901-2244",
      nationalIdMasked: "***-**-2244",
      registrationDate: "2024-08-15",
      supportingDocRef: "DOC-2024-8820",
      supportingInfo: {
        fullName: "Arthur Pendelton",
        dob: "1976-04-11",
        mobile: "(555) 441-8820",
        address: "640 Oak Ridge Dr, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Verified",
      verificationReason: "Verified",
      requestedBy: "Registration Desk",
      requestedDate: "2024-08-15",
      priority: "Low",
      inVerificationQueue: false,
      verificationHistory: [
        {
          dateTime: "2026-12-14 10:15",
          verifiedBy: "Alex Morgan (IDS-2048)",
          previousStatus: "Pending Verification",
          updatedStatus: "Verified",
          notes: "Verified against National ID Card."
        }
      ]
    },
    {
      id: "PT-10756",
      fullName: "Arthur J. Pendelton",
      dob: "1976-04-11",
      gender: "Male",
      mobile: "(555) 441-9900",
      email: "arthur.pendelton@example.org",
      address: "640 Oak Ridge Drive, Springfield",
      nationalIdType: "National ID Card",
      nationalIdRaw: "NID-9901-2244",
      nationalIdMasked: "***-**-2244",
      registrationDate: "2026-12-12",
      supportingDocRef: "DOC-2026-4320",
      supportingInfo: {
        fullName: "Arthur J. Pendelton",
        dob: "1976-04-11",
        mobile: "(555) 441-9900",
        address: "640 Oak Ridge Drive, Springfield"
      },
      simulatedNidResult: "Verified",
      identityStatus: "Verified",
      verificationReason: "Duplicate Profile Verification",
      requestedBy: "Outpatient Desk",
      requestedDate: "2026-12-12",
      priority: "Medium",
      inVerificationQueue: false,
      verificationHistory: [
        {
          dateTime: "2026-12-14 10:22",
          verifiedBy: "Alex Morgan (IDS-2048)",
          previousStatus: "Pending Verification",
          updatedStatus: "Verified",
          notes: "Verified against National ID Card."
        }
      ]
    }
  ];

  // =========================================================================
  // DUPLICATE DETECTION & CONFIDENCE SCORE ENGINE
  // =========================================================================
  function norm(val) {
    return String(val || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function normPhone(val) {
    return String(val || "").replace(/\D/g, "");
  }

  function namesAreSimilar(a, b) {
    const na = norm(a);
    const nb = norm(b);
    if (!na || !nb) return { match: false, exact: false };
    if (na === nb) return { match: true, exact: true };

    const ta = na.split(" ").filter(Boolean);
    const tb = nb.split(" ").filter(Boolean);
    if (!ta.length || !tb.length) return { match: false, exact: false };

    const lastA = ta[ta.length - 1];
    const lastB = tb[tb.length - 1];
    const firstA = ta[0].replace(/\./g, "");
    const firstB = tb[0].replace(/\./g, "");

    // Same last name and either same first name or matching first initial
    if (lastA === lastB && (firstA === firstB || firstA[0] === firstB[0])) {
      return { match: true, exact: false };
    }
    return { match: false, exact: false };
  }

  function getMatchLevel(score) {
    if (score >= 90) return { label: "High Match", colorClass: "match-high" };
    if (score >= 70) return { label: "Possible Match", colorClass: "match-possible" };
    return { label: "Low Match", colorClass: "match-low" };
  }

  function evaluatePair(pA, pB) {
    let score = 0;
    const matchingFields = [];
    const conflictingFields = [];
    const missingFields = [];

    // 1. National ID (35 pts — strongest identifier)
    const nidA = norm(pA.nationalIdRaw);
    const nidB = norm(pB.nationalIdRaw);
    if (!nidA || !nidB) {
      missingFields.push("National ID");
    } else if (nidA === nidB) {
      score += 35;
      matchingFields.push("National ID");
    } else {
      conflictingFields.push("National ID");
    }

    // 2. Date of Birth (25 pts — strong identifier)
    const dobA = norm(pA.dob);
    const dobB = norm(pB.dob);
    if (!dobA || !dobB) {
      missingFields.push("Date of Birth");
    } else if (dobA === dobB) {
      score += 25;
      matchingFields.push("Date of Birth");
    } else {
      conflictingFields.push("Date of Birth");
    }

    // 3. Full Name (15 pts exact / 10 pts similar)
    if (!norm(pA.fullName) || !norm(pB.fullName)) {
      missingFields.push("Full Name");
    } else {
      const nameCmp = namesAreSimilar(pA.fullName, pB.fullName);
      if (nameCmp.exact) {
        score += 15;
        matchingFields.push("Full Name");
      } else if (nameCmp.match) {
        score += 10;
        matchingFields.push("Full Name (Similar)");
      } else {
        conflictingFields.push("Full Name");
      }
    }

    // 4. Mobile Number (10 pts)
    const mobA = normPhone(pA.mobile);
    const mobB = normPhone(pB.mobile);
    if (!mobA || !mobB) {
      missingFields.push("Mobile Number");
    } else if (mobA === mobB) {
      score += 10;
      matchingFields.push("Mobile Number");
    } else {
      conflictingFields.push("Mobile Number");
    }

    // 5. Email Address (8 pts)
    const emA = norm(pA.email);
    const emB = norm(pB.email);
    if (!emA || !emB) {
      missingFields.push("Email Address");
    } else if (emA === emB) {
      score += 8;
      matchingFields.push("Email Address");
    } else {
      conflictingFields.push("Email Address");
    }

    // 6. Residential Address (5 pts)
    const addrA = norm(pA.address);
    const addrB = norm(pB.address);
    if (!addrA || !addrB) {
      missingFields.push("Residential Address");
    } else if (addrA === addrB || addrA.includes(addrB.split(",")[0]) || addrB.includes(addrA.split(",")[0])) {
      score += 5;
      matchingFields.push("Residential Address");
    } else {
      conflictingFields.push("Residential Address");
    }

    // 7. Gender (2 pts)
    const genA = norm(pA.gender);
    const genB = norm(pB.gender);
    if (!genA || !genB) {
      missingFields.push("Gender");
    } else if (genA === genB) {
      score += 2;
      matchingFields.push("Gender");
    } else {
      conflictingFields.push("Gender");
    }

    const boundedScore = Math.min(100, Math.max(0, Math.round(score)));
    const level = getMatchLevel(boundedScore);
    const reason = matchingFields.length
      ? `Matching ${matchingFields.slice(0, 3).join(", ")}`
      : "Low demographic similarity";

    return {
      score: boundedScore,
      matchLevel: level.label,
      matchColorClass: level.colorClass,
      matchingFields,
      conflictingFields,
      missingFields,
      reason
    };
  }

  function canonicalPairKey(idA, idB) {
    return idA < idB ? `${idA}__${idB}` : `${idB}__${idA}`;
  }

  function pairSignature(pA, pB) {
    return [
      norm(pA.fullName),
      norm(pA.dob),
      norm(pA.nationalIdRaw),
      normPhone(pA.mobile),
      norm(pB.fullName),
      norm(pB.dob),
      norm(pB.nationalIdRaw),
      normPhone(pB.mobile)
    ].join("|");
  }

  function buildCandidate(pA, pB, status = "Pending Review", detectedDate = "2026-12-15", reviewNotes = "") {
    const evalResult = evaluatePair(pA, pB);
    const key = canonicalPairKey(pA.id, pB.id);
    return {
      pairId: `DUP-${key}`,
      pairKey: key,
      signature: pairSignature(pA, pB),
      patientAId: pA.id,
      patientBId: pB.id,
      score: evalResult.score,
      matchLevel: evalResult.matchLevel,
      matchColorClass: evalResult.matchColorClass,
      matchingFields: evalResult.matchingFields,
      conflictingFields: evalResult.conflictingFields,
      missingFields: evalResult.missingFields,
      matchReason: evalResult.reason,
      detectedDate,
      status,
      reviewNotes
    };
  }

  // Initial duplicate candidates seeded from existing mock patient records
  const duplicateCandidates = [
    buildCandidate(
      patients.find((p) => p.id === "PT-10428"),
      patients.find((p) => p.id === "PT-10891"),
      "Pending Review",
      "2026-12-15",
      ""
    ),
    buildCandidate(
      patients.find((p) => p.id === "PT-10512"),
      patients.find((p) => p.id === "PT-10704"),
      "Pending Review",
      "2026-12-14",
      ""
    ),
    buildCandidate(
      patients.find((p) => p.id === "PT-10388"),
      patients.find((p) => p.id === "PT-10402"),
      "Not a Duplicate",
      "2026-12-11",
      "Confirmed as distinct household members with different National IDs and mobile numbers."
    ),
    buildCandidate(
      patients.find((p) => p.id === "PT-10755"),
      patients.find((p) => p.id === "PT-10756"),
      "Confirmed Duplicate",
      "2026-12-14",
      "Both records share identical National ID and date of birth; confirmed duplicate ready for merge."
    )
  ];

  // =========================================================================
  // OTHER MODULE RECORDS & MERGE ENGINE (IDS-P1-005)
  // =========================================================================
  // Ensure default linkedRecords & recordStatus exist on all patients
  patients.forEach((p, idx) => {
    if (!p.recordStatus) p.recordStatus = "Active";
    if (p.mergedIntoMasterId === undefined) p.mergedIntoMasterId = null;
    if (!p.linkedRecords) {
      p.linkedRecords = {
        appointments: (idx % 4) + 1,
        medicalHistory: (idx % 3) + 1,
        prescriptions: idx % 3,
        labReports: (idx % 2) + 1,
        admissions: idx % 2,
        billing: (idx % 3) + 1,
        insurance: 1,
        consents: 1,
        documents: (idx % 2) + 1,
        affiliations: 1
      };
    }
  });

  const mergeRequests = [
    {
      id: "MRG-2041",
      pairId: "DUP-PT-10428__PT-10891",
      patientAId: "PT-10428",
      patientBId: "PT-10891",
      requestedBy: "Registration Desk (Staff #118)",
      requestDate: "2026-12-15",
      priority: "High",
      status: "Pending Merge",
      reason: "Duplicate profile created during urgent admission."
    },
    {
      id: "MRG-2042",
      pairId: "DUP-PT-10512__PT-10704",
      patientAId: "PT-10512",
      patientBId: "PT-10704",
      requestedBy: "Emergency Registration (Staff #109)",
      requestDate: "2026-12-14",
      priority: "High",
      status: "Pending Merge",
      reason: "Abbreviated first name created during emergency intake."
    },
    {
      id: "MRG-2043",
      pairId: "DUP-PT-10755__PT-10756",
      patientAId: "PT-10755",
      patientBId: "PT-10756",
      requestedBy: "Alex Morgan (IDS-2048)",
      requestDate: "2026-12-14",
      priority: "High",
      status: "Pending Merge",
      reason: "Confirmed duplicate with both identities verified; ready to merge."
    }
  ];

  const mergeHistory = [
    {
      mergeRefId: "AUD-7000",
      requestId: "MRG-2030",
      masterId: "PT-10639",
      mergedId: "PT-10912",
      patientName: "Priya Nair",
      mergedBy: "Elena Rostova (IDS-2012)",
      dateTime: "2026-12-13 16:10",
      mergeReason: "Outpatient intake duplicate with matching email and birth date.",
      status: "Completed",
      reversed: false,
      confirmationText: "I have reviewed both patient identities and confirmed that they belong to the same patient.",
      mfaVerified: true,
      snapshots: {
        masterBefore: {
          id: "PT-10639",
          fullName: "Priya Nair",
          dob: "1990-02-27",
          gender: "Female",
          mobile: "(555) 419-7731",
          email: "priya.nair@example.org",
          address: "190 Maple Court, Apt 4B",
          nationalIdMasked: "***-**-5501",
          identityStatus: "Verified",
          registrationDate: "2024-11-05"
        },
        secondaryBefore: {
          id: "PT-10912",
          fullName: "priya s. nair",
          dob: "1990-02-27",
          gender: "Female",
          mobile: "(555) 419-7731",
          email: "PRIYA.NAIR@EXAMPLE.ORG",
          address: "190 Maple Court, Apt 4B",
          nationalIdMasked: "Not Provided",
          identityStatus: "Pending Verification",
          registrationDate: "2026-12-13"
        }
      },
      verificationRefs: { recordAStatus: "Verified", recordBStatus: "Pending Verification" },
      duplicateReviewDecision: "Confirmed Duplicate",
      conflictResolutions: { fullName: "Priya Nair", mobile: "(555) 419-7731", email: "priya.nair@example.org", address: "190 Maple Court, Apt 4B" },
      previousValues: { fullName: "Priya Nair", mobile: "(555) 419-7731", email: "priya.nair@example.org", address: "190 Maple Court, Apt 4B" },
      updatedValues: { fullName: "Priya Nair", mobile: "(555) 419-7731", email: "priya.nair@example.org", address: "190 Maple Court, Apt 4B" },
      linkedBefore: {
        master: { appointments: 2, medicalHistory: 2, prescriptions: 1, labReports: 1, admissions: 0, billing: 2, insurance: 1, consents: 1, documents: 1, affiliations: 1 },
        secondary: { appointments: 1, medicalHistory: 0, prescriptions: 1, labReports: 0, admissions: 0, billing: 1, insurance: 0, consents: 1, documents: 1, affiliations: 0 }
      },
      linkedAfter: { appointments: 3, medicalHistory: 2, prescriptions: 2, labReports: 1, admissions: 0, billing: 3, insurance: 1, consents: 2, documents: 2, affiliations: 1 },
      postMergeRecords: [
        { id: "APT-9910", category: "appointments", label: "Post-merge Follow-up Visit (2026-12-14)", createdDate: "2026-12-14", assignedTo: "" },
        { id: "LAB-8821", category: "labReports", label: "Post-merge Lab Panel (2026-12-14)", createdDate: "2026-12-14", assignedTo: "" }
      ]
    }
  ];

  // Mark PT-10912 as Merged into PT-10639 to match AUD-7000
  const _mergedSec = patients.find((p) => p.id === "PT-10912");
  const _mergedMas = patients.find((p) => p.id === "PT-10639");
  if (_mergedSec && _mergedMas) {
    _mergedSec.recordStatus = "Merged";
    _mergedSec.mergedIntoMasterId = "PT-10639";
    _mergedMas.linkedRecords = { ...mergeHistory[0].linkedAfter };
  }

  const recoveryRequests = [
    {
      id: "REC-5001",
      mergeRefId: "AUD-7000",
      masterId: "PT-10639",
      mergedId: "PT-10912",
      patientName: "Priya Nair",
      recoveryReason: "Records Belong to Different Patients",
      supportingNotes: "Patient reported family member sharing household email and address.",
      supportingDocRef: "DOC-2026-4450",
      requestedBy: "Elena Rostova (IDS-2012)",
      requestedDate: "2026-12-14",
      status: "Pending Approval",
      approvedBy: null,
      approvalDate: null,
      approvalNotes: "",
      recoveredBy: null,
      recoveryDate: null,
      auditTrail: null
    }
  ];

  // Approved Facility Configuration (Matches Medora Hospital Single-Facility Setup)
  const approvedFacilities = ["Medora Hospital"];

  // Healthcare Professionals Directory
  const professionals = [
    {
      id: "PRO-4012",
      fullName: "Dr. Arjun Mehta",
      designation: "Senior Cardiologist",
      department: "Cardiology",
      regNumber: "MED-REG-88412",
      regAuthority: "National Medical Council",
      regExpiry: "2028-06-30",
      identityVerificationStatus: "Verified",
      professionalStatus: "Active"
    },
    {
      id: "NUR-1024",
      fullName: "Sarah Johnson",
      designation: "Registered Nurse",
      department: "General Medicine",
      regNumber: "NUR-REG-55201",
      regAuthority: "State Nursing Board",
      regExpiry: "2027-11-15",
      identityVerificationStatus: "Verified",
      professionalStatus: "Active"
    },
    {
      id: "LAB-3081",
      fullName: "Daniel Brooks",
      designation: "Lead Laboratory Technician",
      department: "Laboratory & Pathology",
      regNumber: "LAB-REG-33109",
      regAuthority: "Clinical Laboratory Council",
      regExpiry: "2027-04-20",
      identityVerificationStatus: "Pending Verification",
      professionalStatus: "Active"
    },
    {
      id: "PHM-2019",
      fullName: "Nadia Kapoor",
      designation: "Clinical Pharmacist",
      department: "Pharmacy",
      regNumber: "PHM-REG-77410",
      regAuthority: "Pharmacy Licensing Board",
      regExpiry: "2028-01-31",
      identityVerificationStatus: "Verified",
      professionalStatus: "Active"
    }
  ];

  const affiliationRequests = [
    {
      id: "AFF-3018",
      professionalId: "PRO-4012",
      professionalName: "Dr. Arjun Mehta",
      designation: "Senior Cardiologist",
      department: "Cardiology",
      currentFacility: "None",
      requestedFacility: "Medora Hospital",
      requestedDepartment: "Cardiology",
      affiliationType: "Primary Staff",
      requestedStartDate: "2026-12-20",
      requestReason: "New cardiology department appointment.",
      requestedBy: "HR Onboarding (Staff #305)",
      requestDate: "2026-12-15",
      priority: "High",
      status: "Pending Review",
      supportingDocuments: [
        { name: "Medical Council Registration Certificate.pdf", ref: "DOC-PRO-8841", summary: "Valid registration through 2028-06-30." },
        { name: "Department Assignment Letter.pdf", ref: "DOC-HR-3018", summary: "Signed by Medical Director for Cardiology." }
      ]
    },
    {
      id: "AFF-3019",
      professionalId: "LAB-3081",
      professionalName: "Daniel Brooks",
      designation: "Lead Laboratory Technician",
      department: "Laboratory & Pathology",
      currentFacility: "None",
      requestedFacility: "Medora Hospital",
      requestedDepartment: "Laboratory & Pathology",
      affiliationType: "Full-Time Lab Staff",
      requestedStartDate: "2026-12-22",
      requestReason: "Laboratory shift lead onboarding.",
      requestedBy: "Laboratory Admin (Staff #142)",
      requestDate: "2026-12-14",
      priority: "Medium",
      status: "More Information Required",
      supportingDocuments: [
        { name: "Lab Technician License.pdf", ref: "DOC-LAB-3310", summary: "License verified; identity verification still pending." }
      ]
    }
  ];

  const activeAffiliations = [
    {
      id: "ACT-AFF-101",
      professionalId: "NUR-1024",
      professionalName: "Sarah Johnson",
      designation: "Registered Nurse",
      department: "General Medicine",
      facility: "Medora Hospital",
      affiliationType: "Primary Staff",
      effectiveDate: "2025-03-01",
      status: "Active"
    },
    {
      id: "ACT-AFF-102",
      professionalId: "PHM-2019",
      professionalName: "Nadia Kapoor",
      designation: "Clinical Pharmacist",
      department: "Pharmacy",
      facility: "Medora Hospital",
      affiliationType: "Primary Staff",
      effectiveDate: "2025-07-15",
      status: "Active"
    }
  ];

  const transferRequests = [];

  const affiliationHistory = [
    {
      activityId: "AFH-1001",
      professionalName: "Sarah Johnson",
      professionalId: "NUR-1024",
      previousFacility: "None",
      updatedFacility: "Medora Hospital",
      previousStatus: "Pending Review",
      updatedStatus: "Active",
      action: "Affiliation Approved",
      performedBy: "Elena Rostova (IDS-2012)",
      dateTime: "2025-03-01 09:00",
      reason: "Initial nursing department affiliation approved."
    },
    {
      activityId: "AFH-1002",
      professionalName: "Nadia Kapoor",
      professionalId: "PHM-2019",
      previousFacility: "None",
      updatedFacility: "Medora Hospital",
      previousStatus: "Pending Review",
      updatedStatus: "Active",
      action: "Affiliation Approved",
      performedBy: "Elena Rostova (IDS-2012)",
      dateTime: "2025-07-15 10:15",
      reason: "Clinical pharmacy affiliation approved."
    },
    {
      activityId: "AFH-1003",
      professionalName: "Daniel Brooks",
      professionalId: "LAB-3081",
      previousFacility: "None",
      updatedFacility: "Medora Hospital",
      previousStatus: "Pending Review",
      updatedStatus: "More Information Required",
      action: "More Information Requested",
      performedBy: "Alex Morgan (IDS-2048)",
      dateTime: "2026-12-14 16:30",
      reason: "Identity verification must be completed before approval."
    }
  ];

  const identityAlerts = [
    {
      id: "ALT-901",
      alertType: "Possible duplicate patient",
      severity: "High",
      patientRef: "PT-10428 • Eleanor Vance",
      pairKey: "PT-10428__PT-10891",
      date: "2026-12-15",
      status: "Pending",
      summary: "High-confidence match found with PT-10891 based on National ID, birth date, and phone number."
    },
    {
      id: "ALT-900",
      alertType: "Conflicting patient information",
      severity: "High",
      patientRef: "PT-10922 • Fatima Zahra",
      date: "2026-12-14",
      status: "Pending",
      summary: "Date of birth on referral document conflicts with existing patient profile."
    },
    {
      id: "ALT-898",
      alertType: "Missing identity information",
      severity: "Medium",
      patientRef: "PT-10945 • Liam Chen",
      date: "2026-12-15",
      status: "Pending",
      summary: "Government-issued photo ID is missing from patient registration."
    },
    {
      id: "ALT-895",
      alertType: "Pending identity verification",
      severity: "Medium",
      patientRef: "PT-10877 • Robert Miller",
      date: "2026-12-13",
      status: "In Review",
      summary: "Contact phone number remains unverified after two failed confirmation attempts."
    },
    {
      id: "ALT-892",
      alertType: "Pending professional verification",
      severity: "Medium",
      patientRef: "LAB-3081 • Daniel Brooks",
      date: "2026-12-14",
      status: "Pending",
      summary: "Professional identity verification is required before approving Medora Hospital affiliation."
    }
  ];

  const recentActivities = [
    {
      id: "ACT-501",
      action: "Flagged potential duplicate profile for Eleanor Vance (PT-10428)",
      actor: "Identity Matching Check",
      timestamp: "2026-12-15 09:42",
      category: "Duplicate Patients"
    },
    {
      id: "ACT-500",
      action: "Submitted merge request MRG-2041 for review",
      actor: "Registration Desk (Staff #118)",
      timestamp: "2026-12-15 09:15",
      category: "Merge Requests"
    },
    {
      id: "ACT-499",
      action: "Added Liam Chen (PT-10945) to Identity Verification queue",
      actor: "Walk-In Registration",
      timestamp: "2026-12-15 08:50",
      category: "Identity Verification"
    },
    {
      id: "ACT-498",
      action: "Submitted professional affiliation request AFF-3018 for Dr. Arjun Mehta (PRO-4012)",
      actor: "HR Onboarding (Staff #305)",
      timestamp: "2026-12-15 08:20",
      category: "Affiliations"
    },
    {
      id: "ACT-497",
      action: "Verified identity for David Kowalski (PT-10388)",
      actor: "Alex Morgan (IDS-2048)",
      timestamp: "2026-12-11 15:30",
      category: "Identity Verification"
    }
  ];

  // =========================================================================
  // PUBLIC OPERATIONS
  // =========================================================================
  function getPatientById(patientId) {
    return patients.find((p) => p.id === patientId) || null;
  }

  function getVerificationQueue() {
    return patients.filter((p) => p.inVerificationQueue);
  }

  function getDuplicateCandidateById(pairId) {
    return duplicateCandidates.find((c) => c.pairId === pairId) || null;
  }

  function detectDuplicates() {
    let newlyDetected = 0;
    const today = "2026-12-15";

    for (let i = 0; i < patients.length; i++) {
      for (let j = i + 1; j < patients.length; j++) {
        const pA = patients[i];
        const pB = patients[j];
        if (pA.id === pB.id) continue;

        const key = canonicalPairKey(pA.id, pB.id);
        const sig = pairSignature(pA, pB);
        const existing = duplicateCandidates.find((c) => c.pairKey === key);

        if (existing) {
          // Skip if unchanged (especially Not a Duplicate or already reviewed/pending)
          if (existing.signature === sig) continue;
          // If record data changed after Not a Duplicate, re-evaluate into Pending Review
          const updated = buildCandidate(pA, pB, "Pending Review", today, existing.reviewNotes);
          if (updated.score >= 55) {
            Object.assign(existing, updated);
            newlyDetected++;
          }
          continue;
        }

        const evalResult = evaluatePair(pA, pB);
        if (evalResult.score >= 55) {
          const candidate = buildCandidate(pA, pB, "Pending Review", today, "");
          duplicateCandidates.unshift(candidate);
          newlyDetected++;

          // Add High Match (>=90%) to Identity Alerts without duplicating alerts
          if (candidate.score >= 90 && !identityAlerts.some((a) => a.pairKey === key)) {
            identityAlerts.unshift({
              id: "ALT-" + (902 + identityAlerts.length),
              alertType: "Possible duplicate patient",
              severity: "High",
              patientRef: `${pA.id} • ${pA.fullName}`,
              pairKey: key,
              date: today,
              status: "Pending",
              summary: `High-match duplicate detected (${candidate.score}%) with ${pB.id} (${pB.fullName}).`
            });
          }
        }
      }
    }

    if (newlyDetected > 0) {
      recentActivities.unshift({
        id: "ACT-" + (502 + recentActivities.length),
        action: `Duplicate detection scan identified ${newlyDetected} new potential duplicate pair(s)`,
        actor: "Alex Morgan (IDS-2048)",
        timestamp: formatTimestamp(new Date()),
        category: "Duplicate Patients"
      });
    }

    return newlyDetected;
  }

  function saveDuplicateDecision(pairId, decision, notes, actor) {
    const candidate = getDuplicateCandidateById(pairId);
    if (!candidate) return false;

    const pA = getPatientById(candidate.patientAId);
    const pB = getPatientById(candidate.patientBId);
    const nowStr = formatTimestamp(new Date());

    candidate.reviewNotes = notes || "";
    candidate.reviewedBy = actor;
    candidate.reviewedDate = nowStr;

    if (decision === "Confirm Duplicate") {
      candidate.status = "Confirmed Duplicate";
    } else if (decision === "Not a Duplicate") {
      candidate.status = "Not a Duplicate";
      if (pA && pB) {
        candidate.signature = pairSignature(pA, pB);
      }
    } else {
      candidate.status = "Pending Review";
    }

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `${decision}: ${candidate.patientAId} & ${candidate.patientBId}`,
      actor,
      timestamp: nowStr,
      category: "Duplicate Patients"
    });

    appendAuditEntry({
      category: "Duplicate & Merge History",
      activityType: decision === "Confirm Duplicate" ? "Duplicate Confirmed" : decision === "Not a Duplicate" ? "Not a Duplicate" : "Records Reviewed",
      targetId: `${candidate.patientAId} / ${candidate.patientBId}`,
      targetName: pA ? pA.fullName : candidate.patientAId,
      performedBy: actor,
      previousStatus: "Pending Review",
      updatedStatus: candidate.status,
      result: "Successful",
      requestRef: candidate.pairId,
      reason: notes || candidate.matchReason,
      skipRecentSync: true
    });

    return true;
  }

  function isPendingStatus(status) {
    return status === "Pending" || status === "In Review" || status === "Pending Merge";
  }

  function isPendingVerificationStatus(status) {
    return status !== "Verified";
  }

  function getCounts() {
    const pendingAff = affiliationRequests.filter(
      (r) => r.status === "Pending Review" || r.status === "More Information Required"
    ).length;
    const pendingTransfers = transferRequests.filter((t) => t.status === "Transfer Pending").length;
    return {
      duplicates: duplicateCandidates.filter((c) => c.status === "Pending Review").length,
      merges: mergeRequests.filter((r) => r.status === "Pending Merge").length,
      verifications: getVerificationQueue().filter((p) => isPendingVerificationStatus(p.identityStatus)).length,
      affiliations: pendingAff + pendingTransfers,
      alerts: identityAlerts.filter((r) => isPendingStatus(r.status)).length
    };
  }

  function getMergeRequestById(requestId) {
    return mergeRequests.find((r) => r.id === requestId) || null;
  }

  function getMergeHistoryById(mergeRefId) {
    return mergeHistory.find((h) => h.mergeRefId === mergeRefId) || null;
  }

  function createMergeRequestFromPair(pairId, requestedBy) {
    const candidate = getDuplicateCandidateById(pairId);
    if (!candidate) return { ok: false, message: "Duplicate pair not found." };
    if (candidate.status !== "Confirmed Duplicate") {
      return { ok: false, message: "Only confirmed duplicates can be sent to Merge Requests." };
    }
    const existing = mergeRequests.find((r) => r.pairId === pairId && r.status === "Pending Merge");
    if (existing) {
      return { ok: true, request: existing, alreadyExists: true };
    }
    const newReq = {
      id: "MRG-" + (2043 + mergeRequests.length),
      pairId,
      patientAId: candidate.patientAId,
      patientBId: candidate.patientBId,
      requestedBy: requestedBy || "Alex Morgan (IDS-2048)",
      requestDate: formatTimestamp(new Date()).slice(0, 10),
      priority: candidate.score >= 90 ? "High" : "Medium",
      status: "Pending Merge",
      reason: candidate.reviewNotes || candidate.matchReason
    };
    mergeRequests.unshift(newReq);
    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `Created merge request ${newReq.id} for ${candidate.patientAId} & ${candidate.patientBId}`,
      actor: newReq.requestedBy,
      timestamp: formatTimestamp(new Date()),
      category: "Merge Requests"
    });
    return { ok: true, request: newReq, alreadyExists: false };
  }

  function getProfileCompleteness(p) {
    if (!p) return 0;
    const fields = [p.fullName, p.dob, p.gender, p.mobile, p.email, p.address, p.nationalIdRaw];
    const filled = fields.filter((f) => String(f || "").trim().length > 0).length;
    return Math.round((filled / fields.length) * 100);
  }

  function getTotalLinkedCount(p) {
    if (!p || !p.linkedRecords) return 0;
    return Object.values(p.linkedRecords).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }

  function getOtherLinkedCount(p) {
    if (!p || !p.linkedRecords) return 0;
    const total = getTotalLinkedCount(p);
    return Math.max(0, total - (p.linkedRecords.appointments || 0) - (p.linkedRecords.medicalHistory || 0));
  }

  function checkMergeEligibility(req) {
    if (!req) return { eligible: false, reasonType: "missing", message: "Merge request not found." };
    const pA = getPatientById(req.patientAId);
    const pB = getPatientById(req.patientBId);
    const candidate = getDuplicateCandidateById(req.pairId);

    if (!pA || !pB) {
      return { eligible: false, reasonType: "missing", message: "One or both patient records are missing." };
    }
    if (req.status === "Completed" || pA.recordStatus === "Merged" || pB.recordStatus === "Merged") {
      return { eligible: false, reasonType: "merged", message: "One or both patient records have already been merged." };
    }
    if (!candidate || candidate.status !== "Confirmed Duplicate") {
      return {
        eligible: false,
        reasonType: "not_confirmed",
        message: "Both records must be confirmed as duplicates by an Identity Steward before merging."
      };
    }
    if (pA.identityStatus !== "Verified" || pB.identityStatus !== "Verified") {
      return {
        eligible: false,
        reasonType: "unverified",
        message: "Please verify both patient identities before merging."
      };
    }
    // Critical identity fields (National ID & Date of Birth) must not conflict
    if (norm(pA.dob) !== norm(pB.dob)) {
      return {
        eligible: false,
        reasonType: "critical_conflict",
        message: "Date of Birth conflicts between records. Identity re-verification is required before merging."
      };
    }
    if (norm(pA.nationalIdRaw) && norm(pB.nationalIdRaw) && norm(pA.nationalIdRaw) !== norm(pB.nationalIdRaw)) {
      return {
        eligible: false,
        reasonType: "critical_conflict",
        message: "National ID conflicts between records. Identity re-verification is required before merging."
      };
    }
    // Check for unrelated blocking alerts
    const blockingAlert = identityAlerts.find(
      (a) =>
        isPendingStatus(a.status) &&
        a.pairKey !== canonicalPairKey(pA.id, pB.id) &&
        (a.patientRef.includes(pA.id) || a.patientRef.includes(pB.id)) &&
        a.alertType !== "Possible duplicate patient"
    );
    if (blockingAlert) {
      return {
        eligible: false,
        reasonType: "alert_blocked",
        message: `Unresolved identity alert (${blockingAlert.id}: ${blockingAlert.alertType}) blocks this merge.`
      };
    }
    return { eligible: true, reasonType: "", message: "" };
  }

  function executeMerge(requestId, options) {
    const req = getMergeRequestById(requestId);
    const elig = checkMergeEligibility(req);
    if (!elig.eligible) {
      return { ok: false, message: elig.message };
    }

    const pA = getPatientById(req.patientAId);
    const pB = getPatientById(req.patientBId);
    const master = options.masterId === pA.id ? pA : pB;
    const secondary = options.masterId === pA.id ? pB : pA;

    // Deep snapshots for rollback safety & audit trail
    const masterSnap = JSON.parse(JSON.stringify(master));
    const secondarySnap = JSON.parse(JSON.stringify(secondary));
    const nowStr = formatTimestamp(new Date());
    const mergeRefId = "AUD-" + (7001 + mergeHistory.length);

    try {
      const beforeMasterLinks = { ...master.linkedRecords };
      const beforeSecondaryLinks = { ...secondary.linkedRecords };
      const afterLinks = {};
      Object.keys(beforeMasterLinks).forEach((k) => {
        afterLinks[k] = (Number(beforeMasterLinks[k]) || 0) + (Number(beforeSecondaryLinks[k]) || 0);
      });

      // Apply steward's conflict resolutions to master demographic fields
      const res = options.resolutions || {};
      const previousValues = {
        fullName: master.fullName,
        mobile: master.mobile,
        email: master.email,
        address: master.address
      };

      if (res.fullName) master.fullName = res.fullName;
      if (res.mobile) master.mobile = res.mobile;
      if (res.email !== undefined) master.email = res.email;
      if (res.address) master.address = res.address;

      master.linkedRecords = afterLinks;

      // Mark secondary identity as Merged without deleting it
      secondary.recordStatus = "Merged";
      secondary.mergedIntoMasterId = master.id;
      secondary.inVerificationQueue = false;

      req.status = "Completed";
      req.completedDate = nowStr;

      // Resolve duplicate alert for this pair
      const pairKey = canonicalPairKey(pA.id, pB.id);
      identityAlerts.forEach((a) => {
        if (a.pairKey === pairKey && isPendingStatus(a.status)) {
          a.status = "Resolved";
        }
      });

      const candidate = getDuplicateCandidateById(req.pairId);

      mergeHistory.unshift({
        mergeRefId,
        requestId: req.id,
        masterId: master.id,
        mergedId: secondary.id,
        patientName: master.fullName,
        mergedBy: options.mergedBy,
        dateTime: nowStr,
        mergeReason: options.mergeReason,
        status: "Completed",
        confirmationText: options.confirmationText,
        mfaVerified: true,
        snapshots: {
          masterBefore: masterSnap,
          secondaryBefore: secondarySnap
        },
        verificationRefs: {
          recordAStatus: pA.identityStatus,
          recordBStatus: pB.identityStatus
        },
        duplicateReviewDecision: candidate ? candidate.status : "Confirmed Duplicate",
        conflictResolutions: res,
        previousValues,
        updatedValues: {
          fullName: master.fullName,
          mobile: master.mobile,
          email: master.email,
          address: master.address
        },
        linkedBefore: { master: beforeMasterLinks, secondary: beforeSecondaryLinks },
        linkedAfter: afterLinks
      });

      recentActivities.unshift({
        id: "ACT-" + (502 + recentActivities.length),
        action: `Merged ${secondary.id} into master ${master.id} (${master.fullName})`,
        actor: options.mergedBy,
        timestamp: nowStr,
        category: "Identity Merge"
      });

      appendAuditEntry({
        category: "Duplicate & Merge History",
        activityType: "Merge Completed",
        targetId: `${master.id} / ${secondary.id}`,
        targetName: master.fullName,
        performedBy: options.mergedBy,
        previousStatus: "Pending Merge",
        updatedStatus: "Completed",
        result: "Successful",
        requestRef: mergeRefId,
        reason: options.mergeReason,
        authorizationDetails: "Fresh MFA Verified",
        changes: [
          { field: "Record Status", previous: "Active (Secondary)", updated: `Merged into ${master.id}` },
          { field: "Patient Information", previous: previousValues.fullName, updated: master.fullName }
        ],
        linkedRecordSummary: afterLinks,
        skipRecentSync: true
      });

      return { ok: true, mergeRefId, masterId: master.id, mergedId: secondary.id };
    } catch (err) {
      // Rollback to original state on failure
      Object.assign(master, masterSnap);
      Object.assign(secondary, secondarySnap);
      return { ok: false, message: "Merge failed and original patient states were preserved." };
    }
  }

  function resolveEffectivePatient(patient) {
    if (!patient) return null;
    if (patient.recordStatus === "Merged" && patient.mergedIntoMasterId) {
      return getPatientById(patient.mergedIntoMasterId) || patient;
    }
    return patient;
  }

  function formatTimestamp(dateObj) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
  }

  function recordVerificationDecision(patientId, newStatus, verifiedBy, notes) {
    const patient = getPatientById(patientId);
    if (!patient) return false;

    const previousStatus = patient.identityStatus;
    const nowStr = formatTimestamp(new Date());

    patient.identityStatus = newStatus;
    patient.lastVerifiedDate = nowStr;
    patient.lastVerifiedBy = verifiedBy;
    patient.inVerificationQueue = newStatus !== "Verified";

    patient.verificationHistory.unshift({
      dateTime: nowStr,
      verifiedBy,
      previousStatus,
      updatedStatus: newStatus,
      notes: notes || "No additional notes provided."
    });

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `Updated identity status for ${patient.fullName} (${patient.id}) to ${newStatus}`,
      actor: verifiedBy,
      timestamp: nowStr,
      category: "Identity Verification"
    });

    appendAuditEntry({
      category: "Verification History",
      activityType: newStatus === "Verified" ? "Identity Verified" : newStatus === "Information Mismatch" ? "Information Mismatch" : "More Information Requested",
      targetId: patient.id,
      targetName: patient.fullName,
      performedBy: verifiedBy,
      previousStatus,
      updatedStatus: newStatus,
      result: "Successful",
      reason: notes || "Identity verification decision recorded.",
      changes: [{ field: "Identity Status", previous: previousStatus, updated: newStatus }],
      skipRecentSync: true
    });

    return true;
  }

  function checkIdentityVerified(patientId) {
    const patient = getPatientById(patientId);
    if (!patient || patient.identityStatus !== "Verified") {
      return {
        verified: false,
        message: "Please verify the patient's identity before continuing."
      };
    }
    return { verified: true, message: "" };
  }

  function canMergePatients(primaryId, secondaryId) {
    const first = checkIdentityVerified(primaryId);
    const second = checkIdentityVerified(secondaryId);
    if (!first.verified || !second.verified) {
      return {
        allowed: false,
        message: "Please verify the patient's identity before continuing."
      };
    }
    return { allowed: true, message: "" };
  }

  // =========================================================================
  // IDENTITY SPLIT & RECOVERY ENGINE (IDS-P1-006)
  // =========================================================================
  function getRecoveryRequestById(requestId) {
    return recoveryRequests.find((r) => r.id === requestId) || null;
  }

  function hasActiveRecoveryForMerge(mergeRefId) {
    return recoveryRequests.some(
      (r) => r.mergeRefId === mergeRefId && r.status !== "Rejected" && r.status !== "Recovery Failed"
    );
  }

  function createRecoveryRequest(mergeRefId, data, requestedBy) {
    const mergeEntry = getMergeHistoryById(mergeRefId);
    if (!mergeEntry) return { ok: false, message: "Original merge record not found." };
    if (mergeEntry.reversed || mergeEntry.status === "Reversed") {
      return { ok: false, message: "This merge has already been reversed." };
    }
    if (hasActiveRecoveryForMerge(mergeRefId)) {
      return { ok: false, message: "A recovery request already exists for this merge." };
    }
    if (!data.recoveryReason) {
      return { ok: false, message: "Please select a recovery reason." };
    }

    const nowStr = formatTimestamp(new Date());
    const newRec = {
      id: "REC-" + (5001 + recoveryRequests.length),
      mergeRefId,
      masterId: mergeEntry.masterId,
      mergedId: mergeEntry.mergedId,
      patientName: mergeEntry.patientName,
      recoveryReason: data.recoveryReason,
      supportingNotes: data.supportingNotes || "",
      supportingDocRef: data.supportingDocRef || "",
      requestedBy,
      requestedDate: nowStr.slice(0, 10),
      status: "Pending Approval",
      approvedBy: null,
      approvalDate: null,
      approvalNotes: "",
      recoveredBy: null,
      recoveryDate: null,
      auditTrail: null
    };

    recoveryRequests.unshift(newRec);

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `Submitted recovery request ${newRec.id} for merge ${mergeRefId} (${mergeEntry.masterId} / ${mergeEntry.mergedId})`,
      actor: requestedBy,
      timestamp: nowStr,
      category: "Identity Recovery"
    });

    return { ok: true, request: newRec };
  }

  function reviewRecoveryRequest(requestId, decision, notes, approver) {
    const req = getRecoveryRequestById(requestId);
    if (!req) return { ok: false, message: "Recovery request not found." };
    if (req.status !== "Pending Approval") {
      return { ok: false, message: "Only Pending Approval requests can be reviewed." };
    }
    if (approver === req.requestedBy) {
      appendAuditEntry({
        category: "Recovery History",
        activityType: "Authorization Blocked",
        targetId: `${req.masterId} / ${req.mergedId}`,
        targetName: req.patientName,
        performedBy: approver,
        previousStatus: req.status,
        updatedStatus: req.status,
        result: "Failed",
        requestRef: req.id,
        reason: "Requester attempted to approve/reject their own recovery request."
      });
      return { ok: false, message: "Authorization blocked: the requester cannot approve or reject their own recovery request." };
    }
    if (!String(notes || "").trim()) {
      return { ok: false, message: "Approval or rejection notes are required." };
    }

    const nowStr = formatTimestamp(new Date());
    req.status = decision === "Approve" ? "Approved" : "Rejected";
    req.approvedBy = approver;
    req.approvalDate = nowStr;
    req.approvalNotes = notes.trim();

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `${decision === "Approve" ? "Approved" : "Rejected"} recovery request ${req.id} (${req.masterId} / ${req.mergedId})`,
      actor: approver,
      timestamp: nowStr,
      category: "Identity Recovery"
    });

    return { ok: true, request: req };
  }

  function executeRecovery(requestId, options) {
    const req = getRecoveryRequestById(requestId);
    if (!req) return { ok: false, message: "Recovery request not found." };
    if (req.status !== "Approved") {
      return { ok: false, message: "Recovery cannot proceed without authorization approval." };
    }

    const mergeEntry = getMergeHistoryById(req.mergeRefId);
    if (!mergeEntry || !mergeEntry.snapshots || !mergeEntry.snapshots.masterBefore || !mergeEntry.snapshots.secondaryBefore || !mergeEntry.linkedBefore) {
      return { ok: false, message: "Original merge history is incomplete; record ownership cannot be established safely." };
    }
    if (mergeEntry.reversed || mergeEntry.status === "Reversed") {
      return { ok: false, message: "This merge has already been reversed." };
    }

    const master = getPatientById(req.masterId);
    const secondary = getPatientById(req.mergedId);
    if (!master || !secondary) {
      return { ok: false, message: "One or both patient records could not be found." };
    }

    // Verify all post-merge records have manual ownership assigned
    const postRecords = mergeEntry.postMergeRecords || [];
    const assignments = options.postMergeAssignments || {};
    for (const pr of postRecords) {
      const target = assignments[pr.id];
      if (target !== "master" && target !== "secondary") {
        return { ok: false, message: `Please assign ownership for post-merge record ${pr.id} before completing recovery.` };
      }
    }

    const masterSnap = JSON.parse(JSON.stringify(master));
    const secondarySnap = JSON.parse(JSON.stringify(secondary));
    const nowStr = formatTimestamp(new Date());

    req.status = "In Recovery";

    try {
      const mBefore = mergeEntry.snapshots.masterBefore;
      const sBefore = mergeEntry.snapshots.secondaryBefore;

      // Restore original demographics where appropriate while keeping both identities
      master.fullName = mBefore.fullName;
      master.mobile = mBefore.mobile;
      master.email = mBefore.email;
      master.address = mBefore.address;
      master.recordStatus = "Active";
      master.mergedIntoMasterId = null;

      secondary.fullName = sBefore.fullName;
      secondary.mobile = sBefore.mobile;
      secondary.email = sBefore.email;
      secondary.address = sBefore.address;
      secondary.recordStatus = "Active";
      secondary.mergedIntoMasterId = null;

      // Require identity re-verification before either restored identity can be merged again
      master.identityStatus = "Pending Verification";
      master.inVerificationQueue = true;
      master.verificationReason = "Post-Recovery Identity Re-Verification";
      secondary.identityStatus = "Pending Verification";
      secondary.inVerificationQueue = true;
      secondary.verificationReason = "Post-Recovery Identity Re-Verification";

      // Restore linked record ownership + apply post-merge record assignments
      const restoredMasterLinks = { ...mergeEntry.linkedBefore.master };
      const restoredSecondaryLinks = { ...mergeEntry.linkedBefore.secondary };
      postRecords.forEach((pr) => {
        const target = assignments[pr.id];
        if (target === "master") {
          restoredMasterLinks[pr.category] = (restoredMasterLinks[pr.category] || 0) + 1;
        } else if (target === "secondary") {
          restoredSecondaryLinks[pr.category] = (restoredSecondaryLinks[pr.category] || 0) + 1;
        }
        pr.assignedTo = target;
      });

      master.linkedRecords = restoredMasterLinks;
      secondary.linkedRecords = restoredSecondaryLinks;

      // Mark original merge as Reversed (never delete historical merge record)
      mergeEntry.reversed = true;
      mergeEntry.status = "Reversed";

      req.status = "Recovered";
      req.recoveredBy = options.recoveredBy;
      req.recoveryDate = nowStr;
      req.auditTrail = {
        recoveryRefId: req.id,
        originalMergeRefId: mergeEntry.mergeRefId,
        beforeSnapshots: { master: masterSnap, secondary: secondarySnap },
        afterSnapshots: { master: JSON.parse(JSON.stringify(master)), secondary: JSON.parse(JSON.stringify(secondary)) },
        requestedBy: req.requestedBy,
        approvedBy: req.approvedBy,
        recoveredBy: options.recoveredBy,
        requestDate: req.requestedDate,
        approvalDate: req.approvalDate,
        recoveryDateTime: nowStr,
        recoveryReason: req.recoveryReason,
        ownershipChanges: { master: restoredMasterLinks, secondary: restoredSecondaryLinks, postMergeAssignments: assignments },
        identityStatusChanges: { [master.id]: "Pending Verification", [secondary.id]: "Pending Verification" },
        confirmationText: options.confirmationText,
        mfaVerified: true,
        result: "Recovered"
      };

      recentActivities.unshift({
        id: "ACT-" + (502 + recentActivities.length),
        action: `Restored identities ${master.id} & ${secondary.id} from merge ${mergeEntry.mergeRefId}`,
        actor: options.recoveredBy,
        timestamp: nowStr,
        category: "Identity Recovery"
      });

      appendAuditEntry({
        category: "Recovery History",
        activityType: "Patient Identity Restored",
        targetId: `${master.id} / ${secondary.id}`,
        targetName: master.fullName,
        performedBy: options.recoveredBy,
        previousStatus: "Approved",
        updatedStatus: "Recovered",
        result: "Successful",
        requestRef: req.id,
        reason: req.recoveryReason,
        authorizationDetails: `Approved by ${req.approvedBy} (${req.approvalDate}) & Fresh MFA Verified`,
        changes: [
          { field: "Record Status", previous: `Merged (${secondary.id})`, updated: "Active (Both Restored)" },
          { field: "Identity Status", previous: "Merged", updated: "Pending Verification" }
        ],
        linkedRecordSummary: { master: restoredMasterLinks, secondary: restoredSecondaryLinks },
        skipRecentSync: true
      });

      return { ok: true, recoveryRefId: req.id, masterId: master.id, secondaryId: secondary.id };
    } catch (err) {
      Object.assign(master, masterSnap);
      Object.assign(secondary, secondarySnap);
      req.status = "Recovery Failed";
      return { ok: false, message: "Recovery failed and previous consistent state was preserved." };
    }
  }

  // =========================================================================
  // PROFESSIONAL AFFILIATION MANAGEMENT ENGINE (IDS-P1-007)
  // =========================================================================
  function getProfessionalById(profId) {
    return professionals.find((p) => p.id === profId) || null;
  }

  function getAffiliationRequestById(reqId) {
    return affiliationRequests.find((r) => r.id === reqId) || null;
  }

  function getActiveAffiliationById(affId) {
    return activeAffiliations.find((a) => a.id === affId) || null;
  }

  function getTransferRequestById(transferId) {
    return transferRequests.find((t) => t.id === transferId) || null;
  }

  function approveAffiliation(reqId, effectiveDate, notes, actor) {
    const req = getAffiliationRequestById(reqId);
    if (!req) return { ok: false, message: "Affiliation request not found." };
    const prof = getProfessionalById(req.professionalId);
    if (!prof || prof.identityVerificationStatus !== "Verified") {
      return { ok: false, message: "Professional identity must be verified before approving affiliation." };
    }
    const duplicate = activeAffiliations.find(
      (a) =>
        a.professionalId === req.professionalId &&
        a.facility === req.requestedFacility &&
        a.department === req.requestedDepartment &&
        a.status === "Active"
    );
    if (duplicate) {
      return { ok: false, message: "An active affiliation already exists for this professional at this facility and department." };
    }

    const prevStatus = req.status;
    const nowStr = formatTimestamp(new Date());
    req.status = "Active";
    req.approvedBy = actor;
    req.approvedDate = nowStr;

    activeAffiliations.unshift({
      id: "ACT-AFF-" + (103 + activeAffiliations.length),
      professionalId: prof.id,
      professionalName: prof.fullName,
      designation: prof.designation,
      department: req.requestedDepartment,
      facility: req.requestedFacility,
      affiliationType: req.affiliationType,
      effectiveDate: effectiveDate || req.requestedStartDate,
      status: "Active"
    });

    affiliationHistory.unshift({
      activityId: "AFH-" + (1004 + affiliationHistory.length),
      professionalName: prof.fullName,
      professionalId: prof.id,
      previousFacility: req.currentFacility,
      updatedFacility: req.requestedFacility,
      previousStatus: prevStatus,
      updatedStatus: "Active",
      action: "Affiliation Approved",
      performedBy: actor,
      dateTime: nowStr,
      reason: notes || req.requestReason
    });

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `Approved affiliation ${req.id} for ${prof.fullName} (${prof.id}) at ${req.requestedFacility}`,
      actor,
      timestamp: nowStr,
      category: "Affiliations"
    });

    appendAuditEntry({
      category: "Affiliation History",
      activityType: "Affiliation Approved",
      targetId: prof.id,
      targetName: prof.fullName,
      performedBy: actor,
      previousStatus: prevStatus,
      updatedStatus: "Active",
      result: "Successful",
      requestRef: req.id,
      reason: notes || req.requestReason,
      changes: [{ field: "Affiliation", previous: req.currentFacility, updated: req.requestedFacility }],
      skipRecentSync: true
    });

    return { ok: true };
  }

  function rejectAffiliation(reqId, reason, notes, actor) {
    const req = getAffiliationRequestById(reqId);
    if (!req) return { ok: false, message: "Affiliation request not found." };
    if (!reason) return { ok: false, message: "Please select a rejection reason." };

    const prevStatus = req.status;
    const nowStr = formatTimestamp(new Date());
    req.status = "Rejected";
    req.rejectionReason = reason;
    req.rejectionNotes = notes || "";

    affiliationHistory.unshift({
      activityId: "AFH-" + (1004 + affiliationHistory.length),
      professionalName: req.professionalName,
      professionalId: req.professionalId,
      previousFacility: req.currentFacility,
      updatedFacility: req.requestedFacility,
      previousStatus: prevStatus,
      updatedStatus: "Rejected",
      action: "Affiliation Rejected",
      performedBy: actor,
      dateTime: nowStr,
      reason: notes ? `${reason}: ${notes}` : reason
    });

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `Rejected affiliation ${req.id} for ${req.professionalName} (${reason})`,
      actor,
      timestamp: nowStr,
      category: "Affiliations"
    });

    appendAuditEntry({
      category: "Affiliation History",
      activityType: "Affiliation Rejected",
      targetId: req.professionalId,
      targetName: req.professionalName,
      performedBy: actor,
      previousStatus: prevStatus,
      updatedStatus: "Rejected",
      result: "Successful",
      requestRef: req.id,
      reason: notes ? `${reason}: ${notes}` : reason,
      skipRecentSync: true
    });

    return { ok: true };
  }

  function requestMoreAffiliationInfo(reqId, requiredInfo, notes, actor) {
    const req = getAffiliationRequestById(reqId);
    if (!req) return { ok: false, message: "Affiliation request not found." };
    if (!String(requiredInfo || "").trim()) {
      return { ok: false, message: "Please specify the required information." };
    }

    const prevStatus = req.status;
    const nowStr = formatTimestamp(new Date());
    req.status = "More Information Required";
    req.requestedInfoDetails = requiredInfo.trim();

    affiliationHistory.unshift({
      activityId: "AFH-" + (1004 + affiliationHistory.length),
      professionalName: req.professionalName,
      professionalId: req.professionalId,
      previousFacility: req.currentFacility,
      updatedFacility: req.requestedFacility,
      previousStatus: prevStatus,
      updatedStatus: "More Information Required",
      action: "More Information Requested",
      performedBy: actor,
      dateTime: nowStr,
      reason: notes ? `${requiredInfo}: ${notes}` : requiredInfo
    });

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `Requested additional information for ${req.id} (${req.professionalName})`,
      actor,
      timestamp: nowStr,
      category: "Affiliations"
    });

    appendAuditEntry({
      category: "Affiliation History",
      activityType: "Additional Information Requested",
      targetId: req.professionalId,
      targetName: req.professionalName,
      performedBy: actor,
      previousStatus: prevStatus,
      updatedStatus: "More Information Required",
      result: "Successful",
      requestRef: req.id,
      reason: notes ? `${requiredInfo}: ${notes}` : requiredInfo,
      skipRecentSync: true
    });

    return { ok: true };
  }

  function submitFacilityTransfer(affId, data, actor) {
    const aff = getActiveAffiliationById(affId);
    if (!aff) return { ok: false, message: "Active affiliation not found." };
    const prof = getProfessionalById(aff.professionalId);
    if (!prof || prof.identityVerificationStatus !== "Verified") {
      return { ok: false, message: "Professional identity verification is required before facility transfer." };
    }
    if (!data.destinationFacility || data.destinationFacility === aff.facility) {
      return { ok: false, message: "Cannot transfer to the same facility. A different approved destination facility is required." };
    }
    if (transferRequests.some((t) => t.professionalId === aff.professionalId && t.status === "Transfer Pending")) {
      return { ok: false, message: "A pending transfer request already exists for this professional." };
    }

    const nowStr = formatTimestamp(new Date());
    const newTransfer = {
      id: "TRF-" + (4001 + transferRequests.length),
      affiliationId: aff.id,
      professionalId: aff.professionalId,
      professionalName: aff.professionalName,
      currentFacility: aff.facility,
      currentDepartment: aff.department,
      destinationFacility: data.destinationFacility,
      destinationDepartment: data.destinationDepartment || aff.department,
      effectiveDate: data.effectiveDate,
      requestedDate: nowStr.slice(0, 10),
      reason: data.reason,
      notes: data.notes || "",
      status: "Transfer Pending"
    };
    transferRequests.unshift(newTransfer);

    affiliationHistory.unshift({
      activityId: "AFH-" + (1004 + affiliationHistory.length),
      professionalName: aff.professionalName,
      professionalId: aff.professionalId,
      previousFacility: aff.facility,
      updatedFacility: data.destinationFacility,
      previousStatus: aff.status,
      updatedStatus: "Transfer Pending",
      action: "Transfer Requested",
      performedBy: actor,
      dateTime: nowStr,
      reason: data.reason
    });

    return { ok: true, transfer: newTransfer };
  }

  function reviewTransferRequest(transferId, decision, notes, actor) {
    const trf = getTransferRequestById(transferId);
    if (!trf) return { ok: false, message: "Transfer request not found." };
    const aff = getActiveAffiliationById(trf.affiliationId);
    const nowStr = formatTimestamp(new Date());
    const prevStatus = trf.status;

    if (decision === "Approve") {
      trf.status = "Transferred";
      if (aff) {
        aff.status = "Inactive";
        aff.endDate = trf.effectiveDate;
        activeAffiliations.unshift({
          id: "ACT-AFF-" + (103 + activeAffiliations.length),
          professionalId: trf.professionalId,
          professionalName: trf.professionalName,
          designation: aff.designation,
          department: trf.destinationDepartment,
          facility: trf.destinationFacility,
          affiliationType: aff.affiliationType,
          effectiveDate: trf.effectiveDate,
          status: "Active"
        });
      }
      affiliationHistory.unshift({
        activityId: "AFH-" + (1004 + affiliationHistory.length),
        professionalName: trf.professionalName,
        professionalId: trf.professionalId,
        previousFacility: trf.currentFacility,
        updatedFacility: trf.destinationFacility,
        previousStatus: prevStatus,
        updatedStatus: "Transferred",
        action: "Transfer Completed",
        performedBy: actor,
        dateTime: nowStr,
        reason: notes || trf.reason
      });
    } else {
      trf.status = "Rejected";
      affiliationHistory.unshift({
        activityId: "AFH-" + (1004 + affiliationHistory.length),
        professionalName: trf.professionalName,
        professionalId: trf.professionalId,
        previousFacility: trf.currentFacility,
        updatedFacility: trf.destinationFacility,
        previousStatus: prevStatus,
        updatedStatus: "Rejected",
        action: "Transfer Rejected",
        performedBy: actor,
        dateTime: nowStr,
        reason: notes || "Transfer request rejected."
      });
    }

    recentActivities.unshift({
      id: "ACT-" + (502 + recentActivities.length),
      action: `${decision === "Approve" ? "Approved" : "Rejected"} facility transfer ${trf.id} for ${trf.professionalName}`,
      actor,
      timestamp: nowStr,
      category: "Affiliations"
    });

    return { ok: true };
  }

  // =========================================================================
  // CENTRALIZED APPEND-ONLY AUDIT LOG (IDS-P1-008)
  // =========================================================================
  let auditSeq = 1000;
  const auditLog = [];

  function parseOperatorInfo(actorStr) {
    const raw = String(actorStr || "System");
    const match = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (match) {
      return { name: match[1].trim(), id: match[2].trim(), role: "Identity Steward" };
    }
    return { name: raw, id: "SYS-001", role: raw.includes("Desk") || raw.includes("Intake") || raw.includes("HR") ? "Hospital Staff" : "System" };
  }

  function appendAuditEntry(opts) {
    auditSeq++;
    const op = parseOperatorInfo(opts.performedBy);
    const nowStr = opts.dateTime || formatTimestamp(new Date());
    const entry = Object.freeze({
      activityId: `ACT-${auditSeq}`,
      dateTime: nowStr,
      category: opts.category || "Identity Changes",
      activityType: opts.activityType || "Identity Activity",
      targetId: opts.targetId || "—",
      targetName: opts.targetName || "—",
      performedBy: op.name,
      operatorId: opts.operatorId || op.id,
      operatorRole: opts.operatorRole || op.role,
      previousStatus: opts.previousStatus || "—",
      updatedStatus: opts.updatedStatus || "—",
      result: opts.result || "Successful",
      requestRef: opts.requestRef || "—",
      reason: opts.reason || "—",
      authorizationDetails: opts.authorizationDetails || null,
      changes: Object.freeze((opts.changes || []).map((c) => Object.freeze({ ...c }))),
      linkedRecordSummary: opts.linkedRecordSummary || null
    });

    auditLog.unshift(entry);

    if (!opts.skipRecentSync) {
      recentActivities.unshift({
        id: entry.activityId,
        action: `${entry.activityType}: ${entry.targetName} (${entry.targetId})`,
        actor: `${entry.performedBy} (${entry.operatorId})`,
        timestamp: entry.dateTime,
        category: entry.category
      });
    }

    if (entry.result === "Failed") {
      identityAlerts.unshift({
        id: "ALT-" + (902 + identityAlerts.length),
        alertType: `Blocked / Failed: ${entry.activityType}`,
        severity: "High",
        patientRef: `${entry.targetId} • ${entry.targetName}`,
        date: entry.dateTime.slice(0, 10),
        status: "Pending",
        summary: entry.reason
      });
    }

    return entry;
  }

  // Seed centralized audit log from existing module history so all modules share one source
  (function seedAuditLogFromExistingHistory() {
    patients.forEach((p) => {
      (p.verificationHistory || []).forEach((h) => {
        appendAuditEntry({
          dateTime: h.dateTime,
          category: "Verification History",
          activityType: h.updatedStatus === "Verified" ? "Identity Verified" : h.updatedStatus === "Information Mismatch" ? "Information Mismatch" : "More Information Requested",
          targetId: p.id,
          targetName: p.fullName,
          performedBy: h.verifiedBy,
          previousStatus: h.previousStatus,
          updatedStatus: h.updatedStatus,
          result: "Successful",
          reason: h.notes,
          changes: [{ field: "Identity Status", previous: h.previousStatus, updated: h.updatedStatus }],
          skipRecentSync: true
        });
      });
    });

    mergeHistory.forEach((m) => {
      appendAuditEntry({
        dateTime: m.dateTime,
        category: "Duplicate & Merge History",
        activityType: "Merge Completed",
        targetId: `${m.masterId} / ${m.mergedId}`,
        targetName: m.patientName,
        performedBy: m.mergedBy,
        previousStatus: "Pending Merge",
        updatedStatus: m.status,
        result: "Successful",
        requestRef: m.mergeRefId,
        reason: m.mergeReason,
        authorizationDetails: "Fresh MFA Verified",
        changes: [
          { field: "Record Status", previous: "Active (Secondary)", updated: `Merged into ${m.masterId}` }
        ],
        linkedRecordSummary: m.linkedAfter,
        skipRecentSync: true
      });
    });

    recoveryRequests.forEach((r) => {
      appendAuditEntry({
        dateTime: r.requestedDate + " 10:00",
        category: "Recovery History",
        activityType: "Recovery Requested",
        targetId: `${r.masterId} / ${r.mergedId}`,
        targetName: r.patientName,
        performedBy: r.requestedBy,
        previousStatus: "Completed",
        updatedStatus: r.status,
        result: "Successful",
        requestRef: r.id,
        reason: r.recoveryReason,
        skipRecentSync: true
      });
    });

    affiliationHistory.forEach((a) => {
      appendAuditEntry({
        dateTime: a.dateTime,
        category: "Affiliation History",
        activityType: a.action,
        targetId: a.professionalId,
        targetName: a.professionalName,
        performedBy: a.performedBy,
        previousStatus: a.previousStatus,
        updatedStatus: a.updatedStatus,
        result: "Successful",
        requestRef: a.activityId,
        reason: a.reason,
        changes: [
          { field: "Affiliation", previous: a.previousFacility, updated: a.updatedFacility }
        ],
        skipRecentSync: true
      });
    });

    auditLog.sort((a, b) => b.dateTime.localeCompare(a.dateTime));
  })();

  function getAuditLog() {
    return auditLog;
  }

  function getAuditEntryById(activityId) {
    return auditLog.find((e) => e.activityId === activityId) || null;
  }

  // =========================================================================
  // EXCEPTIONAL IDENTITY ACCESS (IDS-P1-010)
  // =========================================================================
  const ACCESS_STORAGE_KEY = "medora_ids_access_requests_v2";
  const ACCESS_POLICY = {
    name: "Medora Restricted Identity Access Policy v1.0",
    maxDurationMinutes: 60,
    allowedScopes: ["Demographics", "Contact Info", "National ID (Masked)", "Verification History"]
  };

  let demoApproverMode = false;

  function getActiveOperator() {
    if (demoApproverMode) {
      return {
        id: "CMP-1009",
        name: "Dr. Priya Sharma",
        role: "Privacy & Compliance Officer",
        label: "Dr. Priya Sharma (CMP-1009)",
        isApprover: true
      };
    }
    const u = window.Auth && Auth.getSessionUser ? Auth.getSessionUser() : null;
    return {
      id: u ? u.employeeId : "IDS-2048",
      name: u ? u.name : "Alex Morgan",
      role: u ? u.role : "Identity Steward",
      label: u ? `${u.name} (${u.employeeId})` : "Alex Morgan (IDS-2048)",
      isApprover: false
    };
  }

  function setDemoApproverMode(enabled) {
    demoApproverMode = Boolean(enabled);
  }

  function isDemoApproverMode() {
    return demoApproverMode;
  }

  const defaultAccessRequests = [
    {
      id: "ACC-6001",
      accessId: null,
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      requestedBy: "Alex Morgan (IDS-2048)",
      targetId: "PT-10922",
      targetName: "Fatima Zahra",
      restrictedRecord: "Restricted Identity Profile (PT-10922)",
      accessReason: "Identity Verification",
      requestedInfo: ["Demographics", "National ID (Masked)", "Verification History"],
      approvedInfo: [],
      requestedDurationMin: 30,
      approvedDurationMin: null,
      supportingNotes: "Need to inspect referral mismatch details for verification follow-up.",
      requestedDate: "2026-12-15",
      status: "Pending Approval",
      approvedBy: null,
      approvalDate: null,
      approvalNotes: "",
      rejectionReason: "",
      startTime: null,
      expiryTime: null,
      expiresAtMs: null,
      actualEndTime: null,
      revocationReason: ""
    },
    {
      id: "ACC-6002",
      accessId: "GRT-6002",
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      requestedBy: "Alex Morgan (IDS-2048)",
      targetId: "PT-10428",
      targetName: "Eleanor Vance",
      restrictedRecord: "Restricted Identity Profile (PT-10428)",
      accessReason: "Duplicate Record Investigation",
      requestedInfo: ["Demographics", "Contact Info", "National ID (Masked)"],
      approvedInfo: ["Demographics", "Contact Info", "National ID (Masked)"],
      requestedDurationMin: 30,
      approvedDurationMin: 30,
      supportingNotes: "Approved for duplicate profile review.",
      requestedDate: "2026-12-15",
      status: "Active",
      approvedBy: "Dr. Priya Sharma (CMP-1009)",
      approvalDate: "2026-12-15 10:00",
      approvalNotes: "Approved for 30 minutes under restricted scope.",
      rejectionReason: "",
      startTime: "2026-12-15 10:00",
      expiryTime: "2026-12-15 10:30",
      expiresAtMs: Date.now() + 25 * 60 * 1000,
      actualEndTime: null,
      revocationReason: ""
    },
    {
      id: "ACC-6000",
      accessId: "GRT-6000",
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      requestedBy: "Alex Morgan (IDS-2048)",
      targetId: "PT-10877",
      targetName: "Robert Miller",
      restrictedRecord: "Restricted Identity Profile (PT-10877)",
      accessReason: "Identity Verification",
      requestedInfo: ["Contact Info"],
      approvedInfo: ["Contact Info"],
      requestedDurationMin: 15,
      approvedDurationMin: 15,
      supportingNotes: "Phone number follow-up check.",
      requestedDate: "2026-12-13",
      status: "Expired",
      approvedBy: "Dr. Priya Sharma (CMP-1009)",
      approvalDate: "2026-12-13 09:00",
      approvalNotes: "Approved for 15 minutes.",
      rejectionReason: "",
      startTime: "2026-12-13 09:00",
      expiryTime: "2026-12-13 09:15",
      expiresAtMs: Date.now() - 60000,
      actualEndTime: "2026-12-13 09:15",
      revocationReason: ""
    }
  ];

  function loadAccessRequests() {
    try {
      const raw = localStorage.getItem(ACCESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return JSON.parse(JSON.stringify(defaultAccessRequests));
  }

  const accessRequests = loadAccessRequests();

  function saveAccessRequests() {
    try {
      localStorage.setItem(ACCESS_STORAGE_KEY, JSON.stringify(accessRequests));
    } catch {
      // ignore storage errors
    }
  }

  function getAccessRequestById(reqId) {
    return accessRequests.find((r) => r.id === reqId) || null;
  }

  function expireElapsedAccess() {
    const now = Date.now();
    let changed = false;
    accessRequests.forEach((r) => {
      if (r.status === "Active" && r.expiresAtMs && now >= r.expiresAtMs) {
        const nowStr = formatTimestamp(new Date());
        r.status = "Expired";
        r.actualEndTime = nowStr;
        changed = true;
        appendAuditEntry({
          category: "Identity Changes",
          activityType: "Access Expired",
          targetId: r.targetId,
          targetName: r.targetName,
          performedBy: "System Policy Enforcer",
          operatorId: "SYS-001",
          operatorRole: "System",
          previousStatus: "Active",
          updatedStatus: "Expired",
          result: "Successful",
          requestRef: r.id,
          reason: "Temporary access duration elapsed automatically."
        });
      }
    });
    if (changed) saveAccessRequests();
    return changed;
  }

  function submitAccessRequest(data) {
    expireElapsedAccess();
    const op = getActiveOperator();
    if (!data.targetId || !data.restrictedRecord) {
      return { ok: false, message: "Please select a specific patient or professional restricted record." };
    }
    if (!data.accessReason) {
      return { ok: false, message: "Please select a valid reason for access." };
    }
    if (!data.requestedInfo || !data.requestedInfo.length) {
      return { ok: false, message: "Please select the minimum required information." };
    }
    const dur = Number(data.requestedDurationMin);
    if (!dur || dur <= 0) {
      return { ok: false, message: "Please enter a valid access duration." };
    }
    if (dur > ACCESS_POLICY.maxDurationMinutes) {
      appendAuditEntry({
        category: "Identity Changes",
        activityType: "Access Blocked by Policy",
        targetId: data.targetId,
        targetName: data.targetName,
        performedBy: op.label,
        operatorId: op.id,
        operatorRole: op.role,
        result: "Failed",
        reason: `Requested duration (${dur} min) exceeds policy maximum (${ACCESS_POLICY.maxDurationMinutes} min).`
      });
      return { ok: false, message: `Requested duration exceeds the configured access policy limit of ${ACCESS_POLICY.maxDurationMinutes} minutes.` };
    }
    const dup = accessRequests.find(
      (r) =>
        r.requesterId === op.id &&
        r.targetId === data.targetId &&
        (r.status === "Pending Approval" || r.status === "Active" || r.status === "Approved")
    );
    if (dup) {
      return { ok: false, message: `A pending or active access request (${dup.id}) already exists for this record.` };
    }

    const nowStr = formatTimestamp(new Date());
    const newReq = {
      id: "ACC-" + (6001 + accessRequests.length),
      accessId: null,
      requesterId: op.id,
      requesterName: op.name,
      requesterRole: op.role,
      requestedBy: op.label,
      targetId: data.targetId,
      targetName: data.targetName,
      restrictedRecord: data.restrictedRecord,
      accessReason: data.accessReason,
      requestedInfo: data.requestedInfo,
      approvedInfo: [],
      requestedDurationMin: dur,
      approvedDurationMin: null,
      supportingNotes: data.supportingNotes || "",
      requestedDate: nowStr.slice(0, 10),
      status: "Pending Approval",
      approvedBy: null,
      approvalDate: null,
      approvalNotes: "",
      rejectionReason: "",
      startTime: null,
      expiryTime: null,
      expiresAtMs: null,
      actualEndTime: null,
      revocationReason: ""
    };
    accessRequests.unshift(newReq);
    saveAccessRequests();

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Access Requested",
      targetId: newReq.targetId,
      targetName: newReq.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: "None",
      updatedStatus: "Pending Approval",
      result: "Successful",
      requestRef: newReq.id,
      reason: `${newReq.accessReason} (${dur} min)`
    });

    return { ok: true, request: newReq };
  }

  function cancelAccessRequest(reqId) {
    const req = getAccessRequestById(reqId);
    const op = getActiveOperator();
    if (!req) return { ok: false, message: "Request not found." };
    if (req.status !== "Pending Approval") {
      return { ok: false, message: "Only pending requests can be cancelled." };
    }
    const nowStr = formatTimestamp(new Date());
    req.status = "Cancelled";
    req.actualEndTime = nowStr;
    saveAccessRequests();

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Request Cancelled",
      targetId: req.targetId,
      targetName: req.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: "Pending Approval",
      updatedStatus: "Cancelled",
      result: "Successful",
      requestRef: req.id,
      reason: "Cancelled by requester."
    });

    return { ok: true };
  }

  function approveAccessRequest(reqId, opts) {
    expireElapsedAccess();
    const req = getAccessRequestById(reqId);
    const op = getActiveOperator();
    if (!req) return { ok: false, message: "Request not found." };
    if (!op.isApprover) {
      return { ok: false, message: "Only an authorized Privacy & Compliance approver can approve access requests." };
    }
    if (req.requesterId === op.id) {
      return { ok: false, message: "The requester cannot approve their own access request." };
    }
    const dur = Number(opts.durationMin || req.requestedDurationMin);
    if (dur <= 0 || dur > ACCESS_POLICY.maxDurationMinutes) {
      return { ok: false, message: `Approved duration must be between 1 and ${ACCESS_POLICY.maxDurationMinutes} minutes.` };
    }
    if (!opts.approvedInfo || !opts.approvedInfo.length) {
      return { ok: false, message: "Select at least one approved information scope." };
    }
    if (!String(opts.notes || "").trim()) {
      return { ok: false, message: "Approval notes are required." };
    }

    const startMs = Date.now();
    const expiryMs = startMs + dur * 60 * 1000;
    const startStr = formatTimestamp(new Date(startMs));
    const expiryStr = formatTimestamp(new Date(expiryMs));

    req.accessId = "GRT-" + req.id.replace("ACC-", "");
    req.status = "Active";
    req.approvedBy = op.label;
    req.approvalDate = startStr;
    req.approvalNotes = opts.notes.trim();
    req.approvedDurationMin = dur;
    req.approvedInfo = opts.approvedInfo;
    req.startTime = startStr;
    req.expiryTime = expiryStr;
    req.expiresAtMs = expiryMs;
    saveAccessRequests();

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Access Approved",
      targetId: req.targetId,
      targetName: req.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: "Pending Approval",
      updatedStatus: "Active",
      result: "Successful",
      requestRef: req.id,
      reason: opts.notes.trim(),
      authorizationDetails: `Approved for ${dur} min (Fresh MFA Verified)`
    });

    return { ok: true, request: req };
  }

  function rejectAccessRequest(reqId, reason, notes) {
    const req = getAccessRequestById(reqId);
    const op = getActiveOperator();
    if (!req) return { ok: false, message: "Request not found." };
    if (!op.isApprover) {
      return { ok: false, message: "Only an authorized Privacy & Compliance approver can reject access requests." };
    }
    if (req.requesterId === op.id) {
      return { ok: false, message: "The requester cannot reject their own request." };
    }
    if (!reason) return { ok: false, message: "Please select a rejection reason." };

    const nowStr = formatTimestamp(new Date());
    req.status = "Rejected";
    req.approvedBy = op.label;
    req.approvalDate = nowStr;
    req.rejectionReason = reason;
    req.approvalNotes = notes || "";
    req.actualEndTime = nowStr;
    saveAccessRequests();

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Access Rejected",
      targetId: req.targetId,
      targetName: req.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: "Pending Approval",
      updatedStatus: "Rejected",
      result: "Successful",
      requestRef: req.id,
      reason: notes ? `${reason}: ${notes}` : reason
    });

    return { ok: true };
  }

  function endMyAccess(reqId) {
    const req = getAccessRequestById(reqId);
    const op = getActiveOperator();
    if (!req || req.status !== "Active") return { ok: false, message: "No active access found." };

    const nowStr = formatTimestamp(new Date());
    req.status = "Expired";
    req.actualEndTime = nowStr;
    req.expiresAtMs = Date.now();
    saveAccessRequests();

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Access Ended",
      targetId: req.targetId,
      targetName: req.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: "Active",
      updatedStatus: "Expired",
      result: "Successful",
      requestRef: req.id,
      reason: "Requester ended temporary access early."
    });

    return { ok: true };
  }

  function revokeAccess(reqId, reason) {
    const req = getAccessRequestById(reqId);
    const op = getActiveOperator();
    if (!req || req.status !== "Active") return { ok: false, message: "No active access found." };
    if (!op.isApprover) return { ok: false, message: "Only authorized approvers can revoke active access." };
    if (!String(reason || "").trim()) return { ok: false, message: "Revocation reason is required." };

    const nowStr = formatTimestamp(new Date());
    req.status = "Revoked";
    req.revocationReason = reason.trim();
    req.actualEndTime = nowStr;
    req.expiresAtMs = Date.now();
    saveAccessRequests();

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Access Revoked",
      targetId: req.targetId,
      targetName: req.targetName,
      performedBy: op.label,
      operatorId: op.id,
      operatorRole: op.role,
      previousStatus: "Active",
      updatedStatus: "Revoked",
      result: "Successful",
      requestRef: req.id,
      reason: reason.trim()
    });

    return { ok: true };
  }

  function validateAccessForView(reqId) {
    expireElapsedAccess();
    const req = getAccessRequestById(reqId);
    const op = getActiveOperator();
    if (!req) {
      appendAuditEntry({
        category: "Identity Changes",
        activityType: "Unauthorized Access Attempt",
        targetId: reqId,
        targetName: "Unknown",
        performedBy: op.label,
        operatorId: op.id,
        operatorRole: op.role,
        result: "Failed",
        reason: "Attempted to open non-existent restricted access reference."
      });
      return { allowed: false, message: "Restricted access record not found." };
    }
    if (req.status === "Expired") {
      return { allowed: false, expired: true, message: "Your temporary access has expired. Submit a new request if additional access is required." };
    }
    if (req.status !== "Active" || req.requesterId !== op.id) {
      appendAuditEntry({
        category: "Identity Changes",
        activityType: "Unauthorized Access Attempt",
        targetId: req.targetId,
        targetName: req.targetName,
        performedBy: op.label,
        operatorId: op.id,
        operatorRole: op.role,
        result: "Failed",
        requestRef: req.id,
        reason: `Blocked direct access attempt (Status: ${req.status}, Operator: ${op.id}).`
      });
      return { allowed: false, message: "Access denied. Only the authorized requester with active approved access may view this record." };
    }
    return { allowed: true, request: req };
  }

  // =========================================================================
  // PERSONAL SETTINGS & TRANSLATIONS (IDS-P1-011)
  // =========================================================================
  const SETTINGS_STORAGE_KEY = "medora_ids_user_settings_v1";
  const DEFAULT_USER_SETTINGS = {
    profile: {
      fullName: "Alex Morgan",
      mobile: "(555) 204-8810",
      email: "steward@medora.org",
      photo: null,
      employeeId: "IDS-2048",
      role: "Identity Steward",
      department: "Identity & Access Governance",
      hospitalName: "Medora Hospital",
      accountStatus: "Active"
    },
    notifications: {
      duplicateAlerts: true,
      mergeUpdates: true,
      verificationUpdates: true,
      recoveryUpdates: true,
      affiliationUpdates: true,
      accessUpdates: true,
      generalNotifications: true,
      criticalSecurityCompliance: true,
      inApp: true,
      email: true,
      sms: false
    },
    language: "English"
  };

  function loadUserSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          profile: { ...DEFAULT_USER_SETTINGS.profile, ...(parsed.profile || {}) },
          notifications: { ...DEFAULT_USER_SETTINGS.notifications, ...(parsed.notifications || {}), criticalSecurityCompliance: true },
          language: parsed.language || "English"
        };
      }
    } catch {
      // ignore storage errors
    }
    return JSON.parse(JSON.stringify(DEFAULT_USER_SETTINGS));
  }

  let userSettings = loadUserSettings();

  function persistUserSettings() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(userSettings));
    } catch {
      // ignore storage errors
    }
  }

  function getUserSettings() {
    return userSettings;
  }

  function updateProfilePhoto(photoDataUrl) {
    const prev = userSettings.profile.photo ? "Custom Photo" : "Initials Avatar";
    userSettings.profile.photo = photoDataUrl || null;
    persistUserSettings();
    appendAuditEntry({
      category: "Identity Changes",
      activityType: photoDataUrl ? "Profile Photo Updated" : "Profile Photo Removed",
      targetId: userSettings.profile.employeeId,
      targetName: userSettings.profile.fullName,
      performedBy: `${userSettings.profile.fullName} (${userSettings.profile.employeeId})`,
      result: "Successful",
      reason: "Personal profile photo updated in Settings.",
      changes: [{ field: "Profile Photo", previous: prev, updated: photoDataUrl ? "Custom Photo" : "Initials Avatar" }]
    });
  }

  function saveProfileSettings(data) {
    const prevName = userSettings.profile.fullName;
    const prevEmail = userSettings.profile.email;
    const prevMobile = userSettings.profile.mobile;

    userSettings.profile.fullName = data.fullName;
    userSettings.profile.email = data.email;
    userSettings.profile.mobile = data.mobile;
    persistUserSettings();

    const changes = [];
    if (prevName !== data.fullName) changes.push({ field: "Full Name", previous: prevName, updated: data.fullName });
    if (prevEmail !== data.email) changes.push({ field: "Email Address", previous: prevEmail, updated: data.email });
    if (prevMobile !== data.mobile) changes.push({ field: "Mobile Number", previous: prevMobile, updated: data.mobile });

    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Profile Settings Updated",
      targetId: userSettings.profile.employeeId,
      targetName: userSettings.profile.fullName,
      performedBy: `${userSettings.profile.fullName} (${userSettings.profile.employeeId})`,
      result: "Successful",
      reason: "Updated personal profile settings.",
      changes
    });
  }

  function saveNotificationPrefs(prefs) {
    userSettings.notifications = {
      ...userSettings.notifications,
      ...prefs,
      criticalSecurityCompliance: true // Mandatory critical/security alerts cannot be disabled
    };
    persistUserSettings();
    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Notification Preferences Updated",
      targetId: userSettings.profile.employeeId,
      targetName: userSettings.profile.fullName,
      performedBy: `${userSettings.profile.fullName} (${userSettings.profile.employeeId})`,
      result: "Successful",
      reason: "Updated personal notification preferences."
    });
  }

  function saveLanguagePref(lang) {
    const allowed = ["English", "Spanish", "French", "German", "Hindi", "Italian"];
    if (!allowed.includes(lang)) return false;
    const prev = userSettings.language;
    userSettings.language = lang;
    persistUserSettings();
    appendAuditEntry({
      category: "Identity Changes",
      activityType: "Language Preference Updated",
      targetId: userSettings.profile.employeeId,
      targetName: userSettings.profile.fullName,
      performedBy: `${userSettings.profile.fullName} (${userSettings.profile.employeeId})`,
      result: "Successful",
      reason: `Changed portal language to ${lang}`,
      changes: [{ field: "Language", previous: prev, updated: lang }]
    });
    return true;
  }

  const TRANSLATIONS = {
    English: {
      "nav.dashboard": "Dashboard",
      "nav.duplicates": "Duplicate Patients",
      "nav.verification": "Identity Verification",
      "nav.affiliations": "Affiliations",
      "nav.alerts": "Identity Alerts",
      "nav.audit": "Reports & Audit",
      "nav.access": "Access Requests",
      "nav.settings": "Settings",
      "nav.help": "Help & Support",
      "settings.title": "Settings",
      "settings.subtitle": "Manage your personal profile, notification preferences, language, and password.",
      "settings.profile": "Profile",
      "settings.notifications": "Notifications",
      "settings.language": "Language",
      "settings.password": "Change Password",
      "btn.save": "Save Changes",
      "btn.cancel": "Cancel",
      "dash.title": "Identity Dashboard"
    },
    Spanish: {
      "nav.dashboard": "Panel",
      "nav.duplicates": "Pacientes Duplicados",
      "nav.verification": "Verificación de Identidad",
      "nav.affiliations": "Afiliaciones",
      "nav.alerts": "Alertas de Identidad",
      "nav.audit": "Informes y Auditoría",
      "nav.access": "Solicitudes de Acceso",
      "nav.settings": "Configuración",
      "nav.help": "Ayuda y Soporte",
      "settings.title": "Configuración",
      "settings.subtitle": "Administre su perfil personal, notificaciones, idioma y contraseña.",
      "settings.profile": "Perfil",
      "settings.notifications": "Notificaciones",
      "settings.language": "Idioma",
      "settings.password": "Cambiar Contraseña",
      "btn.save": "Guardar Cambios",
      "btn.cancel": "Cancelar",
      "dash.title": "Panel de Identidad"
    },
    French: {
      "nav.dashboard": "Tableau de bord",
      "nav.duplicates": "Patients en double",
      "nav.verification": "Vérification d'identité",
      "nav.affiliations": "Affiliations",
      "nav.alerts": "Alertes d'identité",
      "nav.audit": "Rapports et Audit",
      "nav.access": "Demandes d'accès",
      "nav.settings": "Paramètres",
      "nav.help": "Aide et Support",
      "settings.title": "Paramètres",
      "settings.subtitle": "Gérez votre profil personnel, vos notifications, votre langue et votre mot de passe.",
      "settings.profile": "Profil",
      "settings.notifications": "Notifications",
      "settings.language": "Langue",
      "settings.password": "Changer le mot de passe",
      "btn.save": "Enregistrer",
      "btn.cancel": "Annuler",
      "dash.title": "Tableau d'identité"
    },
    German: {
      "nav.dashboard": "Übersicht",
      "nav.duplicates": "Doppelte Patienten",
      "nav.verification": "Identitätsprüfung",
      "nav.affiliations": "Zugehörigkeiten",
      "nav.alerts": "Identitätswarnungen",
      "nav.audit": "Berichte & Audit",
      "nav.access": "Zugriffsanfragen",
      "nav.settings": "Einstellungen",
      "nav.help": "Hilfe & Support",
      "settings.title": "Einstellungen",
      "settings.subtitle": "Verwalten Sie Ihr Profil, Benachrichtigungen, Sprache und Passwort.",
      "settings.profile": "Profil",
      "settings.notifications": "Benachrichtigungen",
      "settings.language": "Sprache",
      "settings.password": "Passwort ändern",
      "btn.save": "Änderungen speichern",
      "btn.cancel": "Abbrechen",
      "dash.title": "Identitäts-Dashboard"
    },
    Hindi: {
      "nav.dashboard": "डैशबोर्ड",
      "nav.duplicates": "डुप्लिकेट रोगी",
      "nav.verification": "पहचान सत्यापन",
      "nav.affiliations": "संबद्धता",
      "nav.alerts": "पहचान अलर्ट",
      "nav.audit": "रिपोर्ट और ऑडिट",
      "nav.access": "एक्सेस अनुरोध",
      "nav.settings": "सेटिंग्स",
      "nav.help": "सहायता और समर्थन",
      "settings.title": "सेटिंग्स",
      "settings.subtitle": "अपनी व्यक्तिगत प्रोफ़ाइल, सूचनाएं, भाषा और पासवर्ड प्रबंधित करें।",
      "settings.profile": "प्रोफ़ाइल",
      "settings.notifications": "सूचनाएं",
      "settings.language": "भाषा",
      "settings.password": "पासवर्ड बदलें",
      "btn.save": "परिवर्तन सहेजें",
      "btn.cancel": "रद्द करें",
      "dash.title": "पहचान डैशबोर्ड"
    },
    Italian: {
      "nav.dashboard": "Cruscotto",
      "nav.duplicates": "Pazienti Duplicati",
      "nav.verification": "Verifica Identità",
      "nav.affiliations": "Affiliazioni",
      "nav.alerts": "Avvisi Identità",
      "nav.audit": "Report e Audit",
      "nav.access": "Richieste di Accesso",
      "nav.settings": "Impostazioni",
      "nav.help": "Aiuto e Supporto",
      "settings.title": "Impostazioni",
      "settings.subtitle": "Gestisci profilo personale, notifiche, lingua e password.",
      "settings.profile": "Profilo",
      "settings.notifications": "Notifiche",
      "settings.language": "Lingua",
      "settings.password": "Cambia Password",
      "btn.save": "Salva Modifiche",
      "btn.cancel": "Annulla",
      "dash.title": "Cruscotto Identità"
    }
  };

  function t(key) {
    const lang = userSettings.language || "English";
    return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || TRANSLATIONS.English[key] || key;
  }

  // =========================================================================
  // HELP & SUPPORT STORE (IDS-P1-012)
  // =========================================================================
  const TICKETS_STORAGE_KEY = "medora_ids_support_tickets_v2";

  const USER_GUIDES = [
    {
      title: "Getting Started",
      what: "Sign in using your Employee ID or Email and complete mandatory 6-digit MFA verification.",
      how: "Enter credentials on Login, verify the 6-digit code, and land on the Identity Dashboard.",
      restrictions: "MFA cannot be bypassed. Sessions are cleared upon logout.",
      where: "Login & Profile Dropdown",
      route: "#dashboard"
    },
    {
      title: "Identity Dashboard",
      what: "Displays live counts for Duplicate Patients, Merge Requests, Identity Verification, Affiliations, and Alerts.",
      how: "Click any KPI card or task tab to review pending work and recent identity activities.",
      restrictions: "Read-only summary view; actions open the respective module.",
      where: "Sidebar → Dashboard",
      route: "#dashboard"
    },
    {
      title: "Patient Identity Verification",
      what: "Verify registered patient details and National ID information against supporting documents.",
      how: "Search or select a patient, compare fields, run National ID check, and save your decision.",
      restrictions: "Direct editing of patient demographics is disabled. Notes are required for mismatches.",
      where: "Sidebar → Identity Verification",
      route: "#verification"
    },
    {
      title: "Duplicate Detection",
      what: "Identifies potential duplicate patient records and calculates a weighted Match Score.",
      how: "Click Detect Duplicates, open Compare Records, and mark as Confirmed Duplicate or Not a Duplicate.",
      restrictions: "Human review is mandatory; records are never merged automatically.",
      where: "Sidebar → Duplicate Patients",
      route: "#duplicates"
    },
    {
      title: "Patient Record Merge",
      what: "Safely combines confirmed duplicate patient records under a selected Master Record.",
      how: "Open Merge Requests, compare records, select Master Record, resolve conflicts, preview, and confirm with MFA.",
      restrictions: "Both identities must be Verified. Secondary records are marked Merged, never deleted.",
      where: "Sidebar → Duplicate Patients → Merge Requests",
      route: "#duplicates"
    },
    {
      title: "Identity Split & Recovery",
      what: "Reverses incorrect patient merges and restores original patient identities and linked records.",
      how: "From Merge History, click Request Recovery, obtain separate authorization, review post-merge records, and confirm with MFA.",
      restrictions: "Requesters cannot approve their own recovery requests. Both restored records require re-verification.",
      where: "Sidebar → Duplicate Patients → Merge History / Recovery Requests",
      route: "#duplicates"
    },
    {
      title: "Professional Affiliations",
      what: "Reviews and manages healthcare professional affiliations with approved Medora facilities.",
      how: "Open Pending Requests, review registration and documents, and Approve, Reject, or Request More Information.",
      restrictions: "Approval does not grant clinical privileges or system access.",
      where: "Sidebar → Affiliations",
      route: "#affiliations"
    },
    {
      title: "Reports & Audit",
      what: "Generates read-only identity reports and displays the append-only Identity Audit Log.",
      how: "Use the Reports tab to filter, generate, print, or export Excel, or switch to Audit Log to inspect history.",
      restrictions: "Audit entries are immutable and cannot be edited or deleted.",
      where: "Sidebar → Reports & Audit",
      route: "#audit-log"
    },
    {
      title: "Temporary Access Requests",
      what: "Requests time-limited, scoped access to restricted identity records under privacy policy.",
      how: "Click Request Access, choose target, scope, and duration, wait for Compliance approval, then open the record.",
      restrictions: "Max 60 minutes. Self-approval is blocked and access expires automatically.",
      where: "Sidebar → Access Requests",
      route: "#access-requests"
    },
    {
      title: "Settings",
      what: "Manages your personal profile, notification preferences, language, and password.",
      how: "Select Profile, Notifications, Language, or Change Password tabs and save your changes.",
      restrictions: "Role and Employee ID cannot be changed. Contact changes require verification.",
      where: "Sidebar → Settings",
      route: "#settings"
    }
  ];

  const FAQS = [
    { q: "How do I verify a patient's identity?", a: "Open Identity Verification from the sidebar, click Verify Identity on a patient, compare registered vs. supporting details, run the simulated National ID check, and save your decision." },
    { q: "How do I find duplicate patient records?", a: "Go to Duplicate Patients and click Detect Duplicates to scan patient records and calculate Match Scores." },
    { q: "What does the Match Score mean?", a: "It is a simulated recommendation (0–100%) based on matching identifiers like National ID, date of birth, name, and contact info. It is not proof two records are the same person." },
    { q: "Why am I unable to merge patient records?", a: "Merging is blocked unless the pair is Confirmed Duplicate, both identities are Verified, and critical fields (National ID and Date of Birth) do not conflict." },
    { q: "How do I reverse an incorrect merge?", a: "Go to Duplicate Patients → Merge History, click Request Recovery on a completed merge, get authorized approval, and complete the 3-step Split & Recovery workflow." },
    { q: "How do I approve professional affiliations?", a: "Open Affiliations → Pending Requests, click Review, confirm the professional's identity and registration are valid, and click Approve." },
    { q: "How do I request temporary access?", a: "Open Access Requests, click Request Access, select the record, reason, minimum required scope, and duration (up to 60 minutes), then submit for approval." },
    { q: "What happens when temporary access expires?", a: "Access is automatically marked Expired, restricted information is hidden immediately, the view closes, and the expiration is recorded in the Audit Log." },
    { q: "How do I download identity reports?", a: "Open Reports & Audit → Reports, choose a Report Type, click Generate Report, then use Download Excel or Print Report (Save as PDF)." },
    { q: "Can I edit or delete audit records?", a: "No. The Identity Audit Log is strictly read-only and append-only within the prototype." },
    { q: "How do I change my password?", a: "Open Settings → Change Password (or Profile Dropdown → Change Password), enter your current and new password, and complete MFA verification." },
    { q: "How do I contact support?", a: "Open Help & Support → Support Tickets to raise a ticket, or view the configured internal support details under Contact Support." }
  ];

  const SUPPORT_CONTACTS = {
    email: "security-help@medora.org",
    phone: "Ext. 4400",
    hours: "24/7 Hospital Operations",
    teams: [
      { name: "IT Support", desc: "Workstation access, login, and technical issues." },
      { name: "Platform Support", desc: "Identity Steward Portal workflows and reporting assistance." },
      { name: "Privacy & Compliance Support", desc: "Restricted access policies, audit inquiries, and compliance." }
    ]
  };

  const defaultTickets = [
    {
      id: "TKT-1001",
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      subject: "Clarification on post-merge lab record ownership",
      relatedModule: "Identity Split & Recovery",
      category: "Merge & Recovery",
      priority: "Medium",
      description: "Checking standard procedure when a lab report is created after an accidental merge.",
      attachmentRef: "—",
      assignedTeam: "Platform Support",
      submittedDate: "2026-12-14 11:20",
      lastUpdated: "2026-12-14 14:05",
      status: "In Progress",
      conversation: [
        { sender: "Alex Morgan (IDS-2048)", time: "2026-12-14 11:20", message: "Checking standard procedure when a lab report is created after an accidental merge." },
        { sender: "Platform Support (Simulated)", time: "2026-12-14 14:05", message: "Use Step 2 of the Split & Recovery workspace to manually assign post-merge records before confirming recovery." }
      ]
    },
    {
      id: "TKT-1002",
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      subject: "Requesting Excel export format confirmation for Audit Log",
      relatedModule: "Reports & Audit",
      category: "Reports",
      priority: "Low",
      description: "Confirming whether Merge Report includes recovery reference IDs in Excel export.",
      attachmentRef: "—",
      assignedTeam: "Platform Support",
      submittedDate: "2026-12-15 09:10",
      lastUpdated: "2026-12-15 09:10",
      status: "Open",
      conversation: [
        { sender: "Alex Morgan (IDS-2048)", time: "2026-12-15 09:10", message: "Confirming whether Merge Report includes recovery reference IDs in Excel export." }
      ]
    },
    {
      id: "TKT-1003",
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      subject: "Clarification on temporary access duration policy",
      relatedModule: "Access Requests",
      category: "Access Requests",
      priority: "High",
      description: "Checking if 60 minutes is the maximum allowed duration for compliance investigations.",
      attachmentRef: "policy-ref.pdf",
      assignedTeam: "Privacy & Compliance Support",
      submittedDate: "2026-12-13 15:00",
      lastUpdated: "2026-12-13 16:30",
      status: "Awaiting Your Response",
      conversation: [
        { sender: "Alex Morgan (IDS-2048)", time: "2026-12-13 15:00", message: "Checking if 60 minutes is the maximum allowed duration for compliance investigations." },
        { sender: "Privacy & Compliance Support (Simulated)", time: "2026-12-13 16:30", message: "Yes, 60 minutes is the maximum limit. Please confirm if you need a separate request for extended review." }
      ]
    },
    {
      id: "TKT-1004",
      requesterId: "IDS-2048",
      requesterName: "Alex Morgan",
      requesterRole: "Identity Steward",
      subject: "Profile photo upload size question",
      relatedModule: "Settings",
      category: "Other",
      priority: "Low",
      description: "Verified profile photo upload works cleanly in Settings.",
      attachmentRef: "—",
      assignedTeam: "IT Support",
      submittedDate: "2026-12-11 10:00",
      lastUpdated: "2026-12-11 11:15",
      status: "Resolved",
      conversation: [
        { sender: "Alex Morgan (IDS-2048)", time: "2026-12-11 10:00", message: "Verified profile photo upload works cleanly in Settings." },
        { sender: "IT Support (Simulated)", time: "2026-12-11 11:15", message: "Marked as resolved. Let us know if you need further assistance." }
      ]
    }
  ];

  function loadSupportTickets() {
    try {
      const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return JSON.parse(JSON.stringify(defaultTickets));
  }

  const supportTickets = loadSupportTickets();

  function saveSupportTickets() {
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(supportTickets));
    } catch {
      // ignore
    }
  }

  function getMySupportTickets() {
    const prof = userSettings.profile;
    return supportTickets.filter((t) => t.requesterId === prof.employeeId);
  }

  function getSupportTicketById(ticketId) {
    const prof = userSettings.profile;
    const t = supportTickets.find((x) => x.id === ticketId);
    if (!t || t.requesterId !== prof.employeeId) return null;
    return t;
  }

  function containsSensitiveSupportText(text) {
    return /\b(password|otp|token|ssn|social security|\d{3}-\d{2}-\d{4})\b/i.test(text || "");
  }

  function createSupportTicket(data) {
    if (!data.subject || !data.category || !data.description) {
      return { ok: false, message: "Please fill in Subject, Issue Category, and Description." };
    }
    if (containsSensitiveSupportText(data.subject) || containsSensitiveSupportText(data.description)) {
      return { ok: false, message: "Do not include passwords, OTPs, or sensitive patient identification numbers in support tickets." };
    }

    const prof = userSettings.profile;
    const nowStr = formatTimestamp(new Date());
    const team = data.category === "Access Requests" ? "Privacy & Compliance Support" : data.category === "Technical Issue" || data.category === "Login & Password" ? "IT Support" : "Platform Support";

    const newTicket = {
      id: "TKT-" + (1001 + supportTickets.length),
      requesterId: prof.employeeId,
      requesterName: prof.fullName,
      requesterRole: prof.role,
      subject: data.subject.trim(),
      relatedModule: data.relatedModule || "General",
      category: data.category,
      priority: data.priority || "Medium",
      description: data.description.trim(),
      attachmentRef: data.attachmentRef || "—",
      assignedTeam: team,
      submittedDate: nowStr,
      lastUpdated: nowStr,
      status: "Open",
      conversation: [
        { sender: `${prof.fullName} (${prof.employeeId})`, time: nowStr, message: data.description.trim() }
      ]
    };

    supportTickets.unshift(newTicket);
    saveSupportTickets();
    return { ok: true, ticket: newTicket };
  }

  function replySupportTicket(ticketId, message) {
    const t = getSupportTicketById(ticketId);
    if (!t) return { ok: false, message: "Ticket not found." };
    if (!String(message || "").trim()) return { ok: false, message: "Please enter a reply message." };
    if (containsSensitiveSupportText(message)) {
      return { ok: false, message: "Do not include passwords, OTPs, or sensitive identity numbers." };
    }

    const prof = userSettings.profile;
    const nowStr = formatTimestamp(new Date());
    t.conversation.push({ sender: `${prof.fullName} (${prof.employeeId})`, time: nowStr, message: message.trim() });
    t.lastUpdated = nowStr;
    if (t.status === "Awaiting Your Response") t.status = "In Progress";
    saveSupportTickets();
    return { ok: true };
  }

  function updateSupportTicketStatus(ticketId, newStatus) {
    const t = getSupportTicketById(ticketId);
    if (!t) return false;
    const prof = userSettings.profile;
    const nowStr = formatTimestamp(new Date());
    t.status = newStatus;
    t.lastUpdated = nowStr;
    t.conversation.push({
      sender: `${prof.fullName} (${prof.employeeId})`,
      time: nowStr,
      message: `Ticket status updated to ${newStatus}.`
    });
    saveSupportTickets();
    return true;
  }

  return {
    USER_GUIDES,
    FAQS,
    SUPPORT_CONTACTS,
    getMySupportTickets,
    getSupportTicketById,
    createSupportTicket,
    replySupportTicket,
    updateSupportTicketStatus,
    getUserSettings,
    saveProfileSettings,
    updateProfilePhoto,
    saveNotificationPrefs,
    saveLanguagePref,
    t,
    ACCESS_POLICY,
    accessRequests,
    getActiveOperator,
    setDemoApproverMode,
    isDemoApproverMode,
    getAccessRequestById,
    expireElapsedAccess,
    submitAccessRequest,
    cancelAccessRequest,
    approveAccessRequest,
    rejectAccessRequest,
    endMyAccess,
    revokeAccess,
    validateAccessForView,
    approvedFacilities,
    professionals,
    patients,
    duplicateCandidates,
    mergeRequests,
    mergeHistory,
    recoveryRequests,
    affiliationRequests,
    activeAffiliations,
    transferRequests,
    affiliationHistory,
    identityAlerts,
    recentActivities,
    auditLog,
    appendAuditEntry,
    getAuditLog,
    getAuditEntryById,
    getPatientById,
    getProfessionalById,
    getAffiliationRequestById,
    getActiveAffiliationById,
    getTransferRequestById,
    approveAffiliation,
    rejectAffiliation,
    requestMoreAffiliationInfo,
    submitFacilityTransfer,
    reviewTransferRequest,
    getVerificationQueue,
    getDuplicateCandidateById,
    getMergeRequestById,
    getMergeHistoryById,
    getRecoveryRequestById,
    hasActiveRecoveryForMerge,
    createRecoveryRequest,
    reviewRecoveryRequest,
    executeRecovery,
    createMergeRequestFromPair,
    getProfileCompleteness,
    getTotalLinkedCount,
    getOtherLinkedCount,
    checkMergeEligibility,
    executeMerge,
    resolveEffectivePatient,
    detectDuplicates,
    saveDuplicateDecision,
    getCounts,
    recordVerificationDecision,
    checkIdentityVerified,
    canMergePatients
  };
})();
