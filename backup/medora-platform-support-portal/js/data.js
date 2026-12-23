/**
 * MEDORA PLATFORM SUPPORT PANEL — SHARED DEMONSTRATION DATASETS
 * Fictional, simulated cross-portal technical support data for all MEDORA facilities.
 */

window.MedoraData = (function() {
  'use strict';

  const FACILITIES = [
    { id: 'all', name: 'All Authorized Facilities', code: 'ALL' },
    { id: 'st-jude', name: 'St. Jude Medical Center', code: 'SJMC' },
    { id: 'mercy-gen', name: 'Mercy General Hospital', code: 'MGH' },
    { id: 'hope-valley', name: 'Hope Valley Clinic', code: 'HVC' }
  ];

  const DEFAULT_PROFILE = {
    name: 'Alex Morgan',
    role: 'Platform Support Officer',
    staffId: 'MED-PSUP-001',
    medoraId: 'MED-PSUP-001',
    department: 'Platform Support',
    email: 'alex.morgan@medora-platform.org',
    phone: '+1 (312) 555-0194',
    associatedFacilities: ['St. Jude Medical Center', 'Mercy General Hospital', 'Hope Valley Clinic'],
    accountStatus: 'Active',
    mfaStatus: 'Enabled (Mandatory)',
    lastLogin: '2026-12-18 08:42 AM',
    onlineStatus: 'Online'
  };

  const TEAMS = [
    'Platform Support Team',
    'Identity & Security Team',
    'Infrastructure Team',
    'Integration Team',
    'Development Team'
  ];

  const TEAM_STAFF_MAP = {
    'Platform Support Team': ['Alex Morgan (MED-PSUP-001)', 'Priya Nair (MED-PSUP-004)'],
    'Identity & Security Team': ['Devon Brooks (MED-SEC-002)'],
    'Infrastructure Team': ['Kenji Sato (MED-INF-003)'],
    'Integration Team': ['Hannah Cole (MED-INT-005)'],
    'Development Team': ['Hannah Cole (MED-INT-005)', 'Rohan Mehta (MED-DEV-006)']
  };

  const TEAM_MEMBERS = [
    'Alex Morgan (MED-PSUP-001)',
    'Priya Nair (MED-PSUP-004)',
    'Devon Brooks (MED-SEC-002)',
    'Kenji Sato (MED-INF-003)',
    'Hannah Cole (MED-INT-005)',
    'Rohan Mehta (MED-DEV-006)',
    'Unassigned'
  ];

  const USERS = [
    {
      id: 'USR-001',
      name: 'Dr. Sarah Bennett',
      medoraId: 'MED-DOC-001',
      staffId: 'MD-684920-IL',
      role: 'Doctor',
      assignedPortal: 'Doctor Portal',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      associatedFacilities: ['St. Jude Medical Center', 'Mercy General Hospital'],
      email: 'sarah.bennett@stjude-health.org',
      accountStatus: 'Locked',
      lockReason: '5 consecutive failed credential attempts',
      mfaStatus: 'Enabled',
      lastLogin: '2026-12-17 06:18 PM',
      failedAttempts: 5,
      activeSessions: [
        { deviceId: 'DEV-003', deviceName: 'Doctor Mobile (iOS)', ip: '10.24.18.42', startedAt: '2026-12-17 05:50 PM', status: 'Suspended' }
      ],
      linkedTickets: ['TKT-1001'],
      supportActions: [
        { date: '2026-11-28 09:14 AM', action: 'Password Reset', by: 'Alex Morgan (MED-PSUP-001)', ticket: 'TKT-0942', reason: 'Expired credential after leave' }
      ]
    },
    {
      id: 'USR-002',
      name: 'Elena Rostova',
      medoraId: 'MED-REC-001',
      staffId: 'REC-1042-IL',
      role: 'Reception',
      assignedPortal: 'Reception Portal',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      associatedFacilities: ['St. Jude Medical Center'],
      email: 'elena.rostova@stjude-health.org',
      accountStatus: 'Active',
      lockReason: '',
      mfaStatus: 'Enabled',
      lastLogin: '2026-12-18 07:55 AM',
      failedAttempts: 0,
      activeSessions: [
        { deviceId: 'DEV-002', deviceName: 'Reception Workstation 04', ip: '10.24.12.19', startedAt: '2026-12-18 07:55 AM', status: 'Active' }
      ],
      linkedTickets: ['TKT-1002'],
      supportActions: []
    },
    {
      id: 'USR-003',
      name: 'Nurse Maya Lin',
      medoraId: 'MED-NRS-001',
      staffId: 'NRS-2081-IL',
      role: 'Nurse',
      assignedPortal: 'Nurse Portal',
      facilityId: 'mercy-gen',
      facility: 'Mercy General Hospital',
      associatedFacilities: ['Mercy General Hospital'],
      email: 'maya.lin@mercygen-health.org',
      accountStatus: 'Active',
      lockReason: '',
      mfaStatus: 'Enabled',
      lastLogin: '2026-12-18 06:30 AM',
      failedAttempts: 1,
      activeSessions: [
        { deviceId: 'DEV-001', deviceName: 'Nursing Tablet 3B', ip: '10.30.44.108', startedAt: '2026-12-18 06:30 AM', status: 'Active' }
      ],
      linkedTickets: ['TKT-1005', 'TKT-1008'],
      supportActions: []
    },
    {
      id: 'USR-004',
      name: 'Dr. Marcus Vance',
      medoraId: 'MED-LAB-001',
      staffId: 'LAB-3019-IL',
      role: 'Laboratory',
      assignedPortal: 'Laboratory Portal',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      associatedFacilities: ['St. Jude Medical Center'],
      email: 'marcus.vance@stjude-health.org',
      accountStatus: 'Active',
      lockReason: '',
      mfaStatus: 'Re-enrollment Required',
      lastLogin: '2026-12-17 04:10 PM',
      failedAttempts: 2,
      activeSessions: [
        { deviceId: 'DEV-004', deviceName: 'Laboratory Workstation 02', ip: '10.24.19.88', startedAt: '2026-12-17 04:10 PM', status: 'Active' }
      ],
      linkedTickets: ['TKT-1003'],
      supportActions: [
        { date: '2026-12-17 04:45 PM', action: 'MFA Reset', by: 'Priya Nair (MED-PSUP-004)', ticket: 'TKT-0998', reason: 'Lost hardware authenticator token' }
      ]
    },
    {
      id: 'USR-005',
      name: "Liam O'Connor",
      medoraId: 'MED-PHM-001',
      staffId: 'PHM-4012-IL',
      role: 'Pharmacy',
      assignedPortal: 'Pharmacy Portal',
      facilityId: 'hope-valley',
      facility: 'Hope Valley Clinic',
      associatedFacilities: ['Hope Valley Clinic'],
      email: 'liam.oconnor@hopevalley-clinic.org',
      accountStatus: 'Locked',
      lockReason: '6 failed OTP verification attempts',
      mfaStatus: 'Enabled',
      lastLogin: '2026-12-16 05:22 PM',
      failedAttempts: 6,
      activeSessions: [],
      linkedTickets: ['TKT-1004'],
      supportActions: []
    },
    {
      id: 'USR-006',
      name: 'Claire Dubois',
      medoraId: 'MED-BIL-001',
      staffId: 'BIL-5018-IL',
      role: 'Billing',
      assignedPortal: 'Billing Portal',
      facilityId: 'mercy-gen',
      facility: 'Mercy General Hospital',
      associatedFacilities: ['Mercy General Hospital', 'Hope Valley Clinic'],
      email: 'claire.dubois@mercygen-health.org',
      accountStatus: 'Active',
      lockReason: '',
      mfaStatus: 'Enabled',
      lastLogin: '2026-12-18 08:10 AM',
      failedAttempts: 0,
      activeSessions: [],
      linkedTickets: ['TKT-1006'],
      supportActions: []
    },
    {
      id: 'USR-007',
      name: 'Julian Mercer',
      medoraId: 'MED-CMP-001',
      staffId: 'CMP-6011-IL',
      role: 'Compliance Officer',
      assignedPortal: 'Compliance Portal',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      associatedFacilities: ['St. Jude Medical Center', 'Mercy General Hospital', 'Hope Valley Clinic'],
      email: 'julian.mercer@medora-compliance.org',
      accountStatus: 'Active',
      lockReason: '',
      mfaStatus: 'Enabled',
      lastLogin: '2026-12-18 08:02 AM',
      failedAttempts: 0,
      activeSessions: [],
      linkedTickets: [],
      supportActions: []
    }
  ];

  const RECOVERY_REQUESTS = [
    { id: 'REC-REQ-01', userId: 'USR-001', userName: 'Dr. Sarah Bennett', medoraId: 'MED-DOC-001', facilityId: 'st-jude', facility: 'St. Jude Medical Center', requestType: 'Unlock Account', submittedAt: '2026-12-18 08:15 AM', ticketId: 'TKT-1001', status: 'Pending Verification' },
    { id: 'REC-REQ-02', userId: 'USR-005', userName: "Liam O'Connor", medoraId: 'MED-PHM-001', facilityId: 'hope-valley', facility: 'Hope Valley Clinic', requestType: 'Reset Password & Unlock', submittedAt: '2026-12-18 07:40 AM', ticketId: 'TKT-1004', status: 'Pending Verification' },
    { id: 'REC-REQ-03', userId: 'USR-004', userName: 'Dr. Marcus Vance', medoraId: 'MED-LAB-001', facilityId: 'st-jude', facility: 'St. Jude Medical Center', requestType: 'MFA Re-enrollment', submittedAt: '2026-12-17 04:30 PM', ticketId: 'TKT-0998', status: 'Awaiting User Setup' }
  ];

  const RECOVERY_HISTORY = [
    { id: 'REC-HIS-01', userName: 'Dr. Marcus Vance', medoraId: 'MED-LAB-001', action: 'MFA Reset', method: 'Supervisor Callback + Staff ID', ticketId: 'TKT-0998', performedBy: 'Priya Nair (MED-PSUP-004)', timestamp: '2026-12-17 04:45 PM', outcome: 'Completed (Simulated)' },
    { id: 'REC-HIS-02', userName: 'Dr. Sarah Bennett', medoraId: 'MED-DOC-001', action: 'Password Reset', method: 'Registered Email + OTP', ticketId: 'TKT-0942', performedBy: 'Alex Morgan (MED-PSUP-001)', timestamp: '2026-11-28 09:14 AM', outcome: 'Completed (Simulated)' },
    { id: 'REC-HIS-03', userName: 'Elena Rostova', medoraId: 'MED-REC-001', action: 'Unlock Account', method: 'Facility Manager Confirmation', ticketId: 'TKT-0915', performedBy: 'Alex Morgan (MED-PSUP-001)', timestamp: '2026-11-19 10:05 AM', outcome: 'Completed (Simulated)' }
  ];

  const TICKETS = [
    {
      id: 'TKT-1001',
      title: 'Doctor account locked after 5 failed login attempts',
      source: 'User Reported',
      reportedBy: 'Dr. Sarah Bennett',
      createdBy: 'Alex Morgan (MED-PSUP-001)',
      userId: 'MED-DOC-001',
      userRole: 'Doctor',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      affectedPortal: 'Doctor Portal',
      category: 'Login & Authentication',
      priority: 'High',
      assignedTeam: 'Platform Support Team',
      assignedTo: 'Alex Morgan (MED-PSUP-001)',
      createdDate: '2026-12-18 08:15 AM',
      responseDeadline: '2026-12-18 09:15 AM',
      resolutionDeadline: '2026-12-18 12:15 PM',
      remainingTime: '1h 45m',
      slaStatus: 'At Risk',
      status: 'In Progress',
      linkedAlertId: 'ALT-2004',
      linkedServiceId: 'SRV-02',
      linkedDeviceId: 'DEV-003',
      description: 'Physician locked out of Doctor Portal following password update on mobile device (DEV-003). Requires identity verification and account unlock.',
      attachments: ['lockout-screenshot.png'],
      investigationNotes: ['2026-12-18 08:22 AM (Alex Morgan · MED-PSUP-001): Verified 5 failed login attempts from IP 10.24.18.42 at 06:18 PM.'],
      internalComments: ['Waiting for callback verification with Dr. Bennett.'],
      communicationHistory: ['2026-12-18 08:16 AM — Automated acknowledgement sent to sarah.bennett@stjude-health.org.'],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 08:20 AM', actor: 'Alex Morgan (MED-PSUP-001)', text: 'Assigned to Alex Morgan and started investigation.' },
        { time: '2026-12-18 08:15 AM', actor: 'Dr. Sarah Bennett', text: 'Ticket reported via phone call and logged by Alex Morgan.' }
      ]
    },
    {
      id: 'TKT-1002',
      title: 'Reception Portal appointment booking returns HTTP 502 error',
      source: 'User Reported',
      reportedBy: 'Elena Rostova',
      createdBy: 'Elena Rostova (Reception Help & Support)',
      userId: 'MED-REC-001',
      userRole: 'Reception',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      affectedPortal: 'Reception Portal',
      category: 'System Availability',
      priority: 'Critical',
      assignedTeam: 'Development Team',
      assignedTo: 'Hannah Cole (MED-INT-005)',
      createdDate: '2026-12-18 07:50 AM',
      responseDeadline: '2026-12-18 08:20 AM',
      resolutionDeadline: '2026-12-18 10:20 AM',
      remainingTime: 'Breached (-42m)',
      slaStatus: 'Breached',
      status: 'Escalated',
      linkedAlertId: 'ALT-2003',
      linkedServiceId: 'SRV-03',
      linkedDeviceId: 'DEV-002',
      description: 'Receptionist unable to confirm walk-in or scheduled appointments; Appointment Scheduling API (/v2/appointments) returns HTTP 502 Bad Gateway.',
      attachments: ['console-502-error.txt'],
      investigationNotes: ['2026-12-18 08:00 AM (Alex Morgan · MED-PSUP-001): Correlated with ALT-2003 (Appointment Service Unavailable). Escalated to Development Team.'],
      internalComments: ['Dev team investigating connection pool exhaustion on Appointment Service.'],
      communicationHistory: ['2026-12-18 07:58 AM — Informed St. Jude Reception desk of active escalation.'],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: {
        reason: 'Critical HTTP 502 outage affecting front-desk appointment booking',
        targetTeam: 'Development Team',
        assignedStaff: 'Hannah Cole (MED-INT-005)',
        priority: 'Critical',
        notes: 'Requires immediate connection pool recovery'
      },
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 08:02 AM', actor: 'Alex Morgan (MED-PSUP-001)', text: 'Escalated to Development Team (Critical).' },
        { time: '2026-12-18 07:50 AM', actor: 'Elena Rostova', text: 'Incoming ticket submitted via Reception Help & Support.' }
      ]
    },
    {
      id: 'TKT-1003',
      title: 'Laboratory Portal unable to upload diagnostic results (HL7/FHIR timeout)',
      source: 'User Reported',
      reportedBy: 'Dr. Marcus Vance',
      createdBy: 'Dr. Marcus Vance (Laboratory Help & Support)',
      userId: 'MED-LAB-001',
      userRole: 'Laboratory',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      affectedPortal: 'Laboratory Portal',
      category: 'Integration Failure',
      priority: 'High',
      assignedTeam: 'Integration Team',
      assignedTo: 'Hannah Cole (MED-INT-005)',
      createdDate: '2026-12-18 07:10 AM',
      responseDeadline: '2026-12-18 08:10 AM',
      resolutionDeadline: '2026-12-18 11:10 AM',
      remainingTime: '45m',
      slaStatus: 'At Risk',
      status: 'In Progress',
      linkedAlertId: '',
      linkedServiceId: '',
      linkedDeviceId: 'DEV-004',
      description: 'Laboratory staff unable to upload batch diagnostic results; HL7 ORU^R01 messages from Quest LIS queuing with TLS handshake timeout.',
      attachments: [],
      investigationNotes: ['2026-12-18 07:25 AM (Hannah Cole · MED-INT-005): 3 failed HL7 messages in queue; endpoint latency > 4200ms.'],
      internalComments: ['Integration team reviewing TLS handshake timeout with Quest LIS.'],
      communicationHistory: [],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 07:25 AM', actor: 'Hannah Cole (MED-INT-005)', text: 'Added investigation note on HL7 queue.' },
        { time: '2026-12-18 07:10 AM', actor: 'Dr. Marcus Vance', text: 'Incoming ticket submitted via Laboratory Portal.' }
      ]
    },
    {
      id: 'TKT-1004',
      title: 'SMS OTP delivery failure causing Pharmacy Portal login lockout',
      source: 'User Reported',
      reportedBy: "Liam O'Connor",
      createdBy: "Liam O'Connor (Pharmacy Help & Support)",
      userId: 'MED-PHM-001',
      userRole: 'Pharmacy',
      facilityId: 'hope-valley',
      facility: 'Hope Valley Clinic',
      affectedPortal: 'Pharmacy Portal',
      category: 'Login & Authentication',
      priority: 'High',
      assignedTeam: '',
      assignedTo: 'Unassigned',
      createdDate: '2026-12-18 07:40 AM',
      responseDeadline: '2026-12-18 08:40 AM',
      resolutionDeadline: '2026-12-18 12:40 PM',
      remainingTime: '2h 10m',
      slaStatus: 'On Track',
      status: 'New',
      linkedAlertId: 'ALT-2002',
      linkedServiceId: 'SRV-05',
      linkedDeviceId: 'DEV-005',
      description: 'Pharmacist did not receive SMS OTP verification codes due to carrier gateway latency; repeated retries triggered account lockout.',
      attachments: [],
      investigationNotes: [],
      internalComments: [],
      communicationHistory: [],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 07:40 AM', actor: "Liam O'Connor", text: 'Incoming ticket submitted via Pharmacy Portal.' }
      ]
    },
    {
      id: 'TKT-1005',
      title: 'Missing Nursing Tablet 3B reported on Ward 3',
      source: 'User Reported',
      reportedBy: 'Nurse Maya Lin',
      createdBy: 'Alex Morgan (MED-PSUP-001)',
      userId: 'MED-NRS-001',
      userRole: 'Nurse',
      facilityId: 'mercy-gen',
      facility: 'Mercy General Hospital',
      affectedPortal: 'Nurse Portal',
      category: 'Security Issue',
      priority: 'Critical',
      assignedTeam: 'Identity & Security Team',
      assignedTo: 'Devon Brooks (MED-SEC-002)',
      createdDate: '2026-12-18 06:55 AM',
      responseDeadline: '2026-12-18 07:25 AM',
      resolutionDeadline: '2026-12-18 09:25 AM',
      remainingTime: 'Breached (-1h 10m)',
      slaStatus: 'Breached',
      status: 'Escalated',
      linkedAlertId: 'ALT-2005',
      linkedServiceId: '',
      linkedDeviceId: 'DEV-001',
      description: 'Nursing Tablet 3B (DEV-001) could not be located after shift handover. Requires remote session logout and authorized remote wipe.',
      attachments: ['ward3-incident-ref.pdf'],
      investigationNotes: ['2026-12-18 07:05 AM (Alex Morgan · MED-PSUP-001): Remote wipe requested; pending authorization on DEV-001.'],
      internalComments: ['Devon Brooks reviewing wipe authorization.'],
      communicationHistory: ['2026-12-18 07:05 AM — Advised Ward 3 charge nurse of pending session termination.'],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: {
        reason: 'Missing clinical endpoint requires security team wipe authorization',
        targetTeam: 'Identity & Security Team',
        assignedStaff: 'Devon Brooks (MED-SEC-002)',
        priority: 'Critical',
        notes: 'Associated with DEV-001'
      },
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 07:02 AM', actor: 'Alex Morgan (MED-PSUP-001)', text: 'Escalated to Identity & Security Team.' },
        { time: '2026-12-18 06:55 AM', actor: 'Nurse Maya Lin', text: 'Reported missing tablet via phone.' }
      ]
    },
    {
      id: 'TKT-1006',
      title: 'Billing Portal payment gateway timeout on card settlement',
      source: 'User Reported',
      reportedBy: 'Claire Dubois',
      createdBy: 'Claire Dubois (Billing Help & Support)',
      userId: 'MED-BIL-001',
      userRole: 'Billing',
      facilityId: 'mercy-gen',
      facility: 'Mercy General Hospital',
      affectedPortal: 'Billing Portal',
      category: 'Integration Failure',
      priority: 'Medium',
      assignedTeam: 'Integration Team',
      assignedTo: 'Alex Morgan (MED-PSUP-001)',
      createdDate: '2026-12-17 03:20 PM',
      responseDeadline: '2026-12-17 05:20 PM',
      resolutionDeadline: '2026-12-18 03:20 PM',
      remainingTime: 'Completed',
      slaStatus: 'Met',
      status: 'Resolved',
      linkedAlertId: '',
      linkedServiceId: '',
      linkedDeviceId: '',
      description: 'Card settlement requests timed out intermittently between 02:45 PM and 03:15 PM on MedPay Card Gateway.',
      attachments: [],
      investigationNotes: ['2026-12-18 08:50 AM (Alex Morgan · MED-PSUP-001): Gateway TLS certificate rotated by vendor; verified connectivity restored.'],
      internalComments: [],
      communicationHistory: ['2026-12-18 09:05 AM — Confirmed with Claire Dubois that settlements succeed.'],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: {
        summary: 'Vendor gateway endpoint recovered after TLS certificate rotation.',
        correctiveAction: 'Verified 12 consecutive successful health checks on MedPay Card Gateway.',
        attachment: ''
      },
      resolutionNotes: 'Vendor gateway endpoint recovered after TLS rotation. Verified 12 consecutive successful health checks.',
      timeline: [
        { time: '2026-12-18 09:05 AM', actor: 'Alex Morgan (MED-PSUP-001)', text: 'Marked as Resolved.' },
        { time: '2026-12-17 03:20 PM', actor: 'Claire Dubois', text: 'Reported payment gateway timeout.' }
      ]
    },
    {
      id: 'TKT-1007',
      title: 'Overnight clinical database backup job failed (BKP-20261218-02)',
      source: 'System Generated',
      reportedBy: 'Backup Scheduler',
      createdBy: 'System Generated (Automated Alert)',
      userId: 'SYSTEM',
      userRole: 'System Monitor',
      facilityId: 'all',
      facility: 'Platform-Wide',
      affectedPortal: 'All Portals / Platform-Wide',
      category: 'Backup & Recovery',
      priority: 'Critical',
      assignedTeam: 'Infrastructure Team',
      assignedTo: 'Kenji Sato (MED-INF-003)',
      createdDate: '2026-12-18 02:18 AM',
      responseDeadline: '2026-12-18 02:48 AM',
      resolutionDeadline: '2026-12-18 06:48 AM',
      remainingTime: 'Breached (-3h 40m)',
      slaStatus: 'Breached',
      status: 'In Progress',
      linkedAlertId: 'ALT-2001',
      linkedServiceId: 'DB-03',
      linkedDeviceId: '',
      description: 'Scheduled incremental backup BKP-20261218-02 failed with exit code 28 due to snapshot staging volume quota threshold (94%).',
      attachments: ['backup-log-0218.txt'],
      investigationNotes: ['2026-12-18 06:10 AM (Kenji Sato · MED-INF-003): Storage pool at 94% capacity; Infrastructure Team expanding snapshot target.'],
      internalComments: [],
      communicationHistory: [],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 06:10 AM', actor: 'Kenji Sato (MED-INF-003)', text: 'Started investigation on staging volume.' },
        { time: '2026-12-18 02:18 AM', actor: 'System Generated', text: 'Auto-created from critical Backup Failure Alert ALT-2001.' }
      ]
    },
    {
      id: 'TKT-1008',
      title: 'Nurse Portal unable to save patient vitals on Ward 3',
      source: 'User Reported',
      reportedBy: 'Nurse Maya Lin',
      createdBy: 'Nurse Maya Lin (Nurse Help & Support)',
      userId: 'MED-NRS-001',
      userRole: 'Nurse',
      facilityId: 'mercy-gen',
      facility: 'Mercy General Hospital',
      affectedPortal: 'Nurse Portal',
      category: 'Software Error',
      priority: 'High',
      assignedTeam: 'Platform Support Team',
      assignedTo: 'Unassigned',
      createdDate: '2026-12-18 09:40 AM',
      responseDeadline: '2026-12-18 10:40 AM',
      resolutionDeadline: '2026-12-18 01:40 PM',
      remainingTime: '1h 15m',
      slaStatus: 'On Track',
      status: 'Assigned',
      linkedAlertId: '',
      linkedServiceId: '',
      linkedDeviceId: '',
      description: 'Saving vital signs form throws validation timeout when Ward 3 tablet switches between Wi-Fi access points.',
      attachments: [],
      investigationNotes: [],
      internalComments: [],
      communicationHistory: [],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 09:40 AM', actor: 'Nurse Maya Lin', text: 'Incoming ticket submitted via Nurse Portal (routed to Platform Support Team).' }
      ]
    },
    {
      id: 'TKT-1009',
      title: 'Doctor Portal e-prescription submission returns 504 timeout',
      source: 'User Reported',
      reportedBy: 'Dr. Sarah Bennett',
      createdBy: 'Dr. Sarah Bennett (Doctor Help & Support)',
      userId: 'MED-DOC-001',
      userRole: 'Doctor',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      affectedPortal: 'Doctor Portal',
      category: 'Software Error',
      priority: 'High',
      assignedTeam: 'Development Team',
      assignedTo: 'Rohan Mehta (MED-DEV-006)',
      createdDate: '2026-12-18 10:05 AM',
      responseDeadline: '2026-12-18 11:05 AM',
      resolutionDeadline: '2026-12-18 02:05 PM',
      remainingTime: '1h 50m',
      slaStatus: 'On Track',
      status: 'Assigned',
      linkedAlertId: '',
      linkedServiceId: 'SRV-04',
      linkedDeviceId: '',
      description: 'Submitting outpatient e-prescription from Doctor Portal intermittently times out at 30s when pharmacy drug-interaction check runs.',
      attachments: [],
      investigationNotes: [],
      internalComments: [],
      communicationHistory: [],
      requestedInfo: [],
      userResponses: [],
      escalationDetails: null,
      resolutionDetails: null,
      resolutionNotes: '',
      timeline: [
        { time: '2026-12-18 10:05 AM', actor: 'Dr. Sarah Bennett', text: 'Incoming ticket submitted via Doctor Portal.' }
      ]
    }
  ];

  const ALERTS = [
    {
      id: 'ALT-2001',
      title: 'Database backup failed (BKP-20261218-02)',
      category: 'Server Alerts',
      source: 'Backup Scheduler',
      severity: 'Critical',
      detectedAt: '2026-12-18 02:18 AM',
      facilityId: 'all',
      affectedService: 'Platform-Wide · Primary Clinical DB',
      acknowledged: false,
      acknowledgedBy: null,
      resolved: false,
      linkedTicketId: 'TKT-1007',
      summary: 'Incremental database backup failed with exit code 28 (snapshot storage threshold exceeded).'
    },
    {
      id: 'ALT-2002',
      title: 'SMS gateway degraded (OTP latency > 8.5s)',
      category: 'Integration Alerts',
      source: 'Notification Gateway Monitor',
      severity: 'High',
      detectedAt: '2026-12-18 07:32 AM',
      facilityId: 'hope-valley',
      affectedService: 'Hope Valley Clinic · SMS Gateway',
      acknowledged: false,
      acknowledgedBy: null,
      resolved: false,
      linkedTicketId: 'TKT-1004',
      summary: 'Upstream SMS carrier reporting 14% delivery failures and elevated OTP queue depth.'
    },
    {
      id: 'ALT-2003',
      title: 'Appointment API unavailable (HTTP 502)',
      category: 'Server Alerts',
      source: 'API Health Probe',
      severity: 'Critical',
      detectedAt: '2026-12-18 07:48 AM',
      facilityId: 'st-jude',
      affectedService: 'St. Jude Medical Center · Appointment Service',
      acknowledged: true,
      acknowledgedBy: 'Alex Morgan (MED-PSUP-001)',
      resolved: false,
      linkedTicketId: 'TKT-1002',
      summary: 'Appointment booking endpoint returning 502 Bad Gateway across Reception and Doctor portals.'
    },
    {
      id: 'ALT-2004',
      title: 'Suspicious login attempts detected (MED-DOC-001)',
      category: 'Security Alerts',
      source: 'Identity Guard',
      severity: 'High',
      detectedAt: '2026-12-17 06:18 PM',
      facilityId: 'st-jude',
      affectedService: 'St. Jude Medical Center · Authentication API',
      acknowledged: false,
      acknowledgedBy: null,
      resolved: false,
      linkedTicketId: 'TKT-1001',
      summary: '5 consecutive failed credential attempts triggered automatic account lockout.'
    },
    {
      id: 'ALT-2005',
      title: 'Ticket SLA breached on TKT-1005 (Missing Device)',
      category: 'Ticket Alerts',
      source: 'SLA Monitor',
      severity: 'High',
      detectedAt: '2026-12-18 09:26 AM',
      facilityId: 'mercy-gen',
      affectedService: 'Mercy General Hospital · Device Security',
      acknowledged: false,
      acknowledgedBy: null,
      resolved: false,
      linkedTicketId: 'TKT-1005',
      summary: 'Critical device security ticket exceeded 2.5-hour resolution SLA target.'
    }
  ];

  const SERVICES = [
    { id: 'SRV-01', name: 'MEDORA Application Service', env: 'Production (Platform-Wide)', status: 'Operational', availability: '99.98%', responseTime: '94 ms', errorRate: '0.01%', lastCheck: '2026-12-18 11:20 AM', lastIncident: '2026-11-12', technicalSummary: 'All web application nodes healthy and serving requests within normal latency.', linkedTicket: '' },
    { id: 'SRV-02', name: 'Authentication Service', env: 'Production (Platform-Wide)', status: 'Operational', availability: '99.95%', responseTime: '112 ms', errorRate: '0.08%', lastCheck: '2026-12-18 11:20 AM', lastIncident: '2026-12-03', technicalSummary: 'SSO and MFA token verification operating normally.', linkedTicket: '' },
    { id: 'SRV-03', name: 'Appointment Service', env: 'Production (Platform-Wide)', status: 'Unavailable', availability: '96.40%', responseTime: '5000+ ms', errorRate: '68.4%', lastCheck: '2026-12-18 11:20 AM', lastIncident: '2026-12-18', technicalSummary: 'Appointment scheduling worker pool exhausted; returning HTTP 502 Bad Gateway.', linkedTicket: 'TKT-1002' },
    { id: 'SRV-04', name: 'Prescription Service', env: 'Production (Platform-Wide)', status: 'Operational', availability: '99.99%', responseTime: '148 ms', errorRate: '0.02%', lastCheck: '2026-12-18 11:20 AM', lastIncident: '2026-10-21', technicalSummary: 'e-Prescribing core service operational; intermittent latency reported in TKT-1009.', linkedTicket: 'TKT-1009' },
    { id: 'SRV-05', name: 'Notification Service', env: 'Production (Platform-Wide)', status: 'Degraded', availability: '98.12%', responseTime: '3200 ms', errorRate: '14.0%', lastCheck: '2026-12-18 11:20 AM', lastIncident: '2026-12-18', technicalSummary: 'SMS OTP carrier experiencing elevated delivery latency (> 8.5s).', linkedTicket: 'TKT-1004' }
  ];

  const APIS = [
    { id: 'API-01', name: 'Core Auth & MFA API (/v2/auth)', status: 'Operational', responseTime: '112 ms', errorRate: '0.08%', lastChecked: '2026-12-18 11:20 AM', technicalSummary: 'Token issuance and MFA verification endpoints healthy.', linkedTicket: '' },
    { id: 'API-02', name: 'Appointment Scheduling API (/v2/appointments)', status: 'Unavailable', responseTime: '5000+ ms', errorRate: '68.4%', lastChecked: '2026-12-18 11:20 AM', technicalSummary: '502 Bad Gateway on POST /v2/appointments/confirm.', linkedTicket: 'TKT-1002' },
    { id: 'API-03', name: 'Laboratory HL7 Ingestion API (/v2/labs)', status: 'Degraded', responseTime: '1420 ms', errorRate: '4.20%', lastChecked: '2026-12-18 11:20 AM', technicalSummary: 'Elevated TLS handshake latency with external Lab LIS.', linkedTicket: 'TKT-1003' },
    { id: 'API-04', name: 'e-Prescribing API (/v2/rx)', status: 'Operational', responseTime: '148 ms', errorRate: '0.02%', lastChecked: '2026-12-18 11:20 AM', technicalSummary: 'Prescription API nominal across facilities.', linkedTicket: '' }
  ];

  const DATABASES = [
    { id: 'DB-01', name: 'MEDORA Primary Clinical Cluster', availability: 'Operational', connectionStatus: 'Connected (42/150 pools)', storageUsage: '74% (1.48 TB / 2.0 TB)', lastCheck: '2026-12-18 11:20 AM', technicalSummary: 'Primary read/write replica healthy with 0 replication lag.', linkedTicket: '' },
    { id: 'DB-02', name: 'Identity & Audit Ledger DB', availability: 'Operational', connectionStatus: 'Connected (18/80 pools)', storageUsage: '52% (260 GB / 500 GB)', lastCheck: '2026-12-18 11:20 AM', technicalSummary: 'Immutable audit ledger and identity store operating normally.', linkedTicket: '' },
    { id: 'DB-03', name: 'Backup Snapshot Staging Volume', availability: 'Degraded', connectionStatus: 'Connected (Quota Warning)', storageUsage: '94% (940 GB / 1.0 TB)', lastCheck: '2026-12-18 11:20 AM', technicalSummary: 'Staging volume exceeded 90% threshold, causing overnight backup failure.', linkedTicket: 'TKT-1007' }
  ];

  const BACKGROUND_JOBS = [
    { id: 'JOB-101', name: 'Nightly Incremental DB Backup', schedule: 'Daily 02:00 AM', lastExecution: '2026-12-18 02:18 AM', nextExecution: '2026-12-19 02:00 AM', status: 'Failed', technicalSummary: 'Aborted with exit code 28: insufficient snapshot staging quota.', linkedTicket: 'TKT-1007' },
    { id: 'JOB-102', name: 'HL7/FHIR Queue Retry Worker', schedule: 'Every 5 mins', lastExecution: '2026-12-18 11:15 AM', nextExecution: '2026-12-18 11:20 AM', status: 'Warning', technicalSummary: '3 messages pending retry due to Quest LIS timeout.', linkedTicket: 'TKT-1003' },
    { id: 'JOB-103', name: 'SLA Breach Escalation Scanner', schedule: 'Every 10 mins', lastExecution: '2026-12-18 11:10 AM', nextExecution: '2026-12-18 11:20 AM', status: 'Completed', technicalSummary: 'Scanned active ticket SLA deadlines cleanly.', linkedTicket: '' },
    { id: 'JOB-104', name: 'Inactive Session Reaper', schedule: 'Hourly', lastExecution: '2026-12-18 11:00 AM', nextExecution: '2026-12-18 12:00 PM', status: 'Completed', technicalSummary: 'Expired idle sessions purged without errors.', linkedTicket: '' }
  ];

  const ERROR_LOGS = [
    { id: 'ERR-901', timestamp: '2026-12-18 07:48 AM', service: 'Appointment Service', severity: 'Critical', summary: 'Upstream connection pool exhausted (HTTP 502 Bad Gateway)', linkedTicket: 'TKT-1002' },
    { id: 'ERR-902', timestamp: '2026-12-18 07:32 AM', service: 'Notification Service', severity: 'High', summary: 'SMS carrier gateway timeout after 8500ms on OTP dispatch', linkedTicket: 'TKT-1004' },
    { id: 'ERR-903', timestamp: '2026-12-18 07:09 AM', service: 'Laboratory HL7 API', severity: 'High', summary: 'TLS handshake timeout with external Lab LIS endpoint', linkedTicket: 'TKT-1003' },
    { id: 'ERR-904', timestamp: '2026-12-18 02:18 AM', service: 'Backup Scheduler', severity: 'Critical', summary: 'Snapshot write aborted: insufficient staging volume quota', linkedTicket: 'TKT-1007' }
  ];

  const DEVICES = [
    {
      id: 'DEV-001',
      name: 'Nursing Tablet 3B',
      type: 'Tablet',
      os: 'iPadOS 17.6',
      associatedUser: 'Nurse Maya Lin (MED-NRS-001)',
      department: 'Inpatient Ward 3',
      facilityId: 'mercy-gen',
      facility: 'Mercy General Hospital',
      enrollmentDate: '2026-04-12',
      lastActive: '2026-12-18 06:40 AM',
      status: 'Missing / Pending Wipe',
      sessionStatus: 'Active Session',
      enrollmentStatus: 'Enrolled',
      securityCapabilities: ['MDM Managed', 'Encrypted Storage', 'Remote Logout', 'Remote Wipe'],
      linkedTickets: ['TKT-1005'],
      wipeRequest: {
        requestedBy: 'Alex Morgan (MED-PSUP-001)',
        reason: 'Device reported missing on Ward 3 after shift handover',
        wipeScope: 'MEDORA App Data & Cached Credentials (Simulated)',
        ticketId: 'TKT-1005',
        authStatus: 'Pending Authorization',
        authorizedBy: null,
        executionStatus: 'Not Executed'
      },
      activityHistory: [
        { time: '2026-12-18 06:40 AM', event: 'Last telemetry check-in on Ward 3 Wi-Fi' },
        { time: '2026-12-18 06:55 AM', event: 'Reported missing by Nurse Maya Lin (TKT-1005)' }
      ]
    },
    {
      id: 'DEV-002',
      name: 'Reception Workstation 04',
      type: 'Workstation',
      os: 'Windows 11 Enterprise',
      associatedUser: 'Elena Rostova (MED-REC-001)',
      department: 'Front Desk & Admissions',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      enrollmentDate: '2026-01-19',
      lastActive: '2026-12-18 11:18 AM',
      status: 'Active',
      sessionStatus: 'Active Session',
      enrollmentStatus: 'Enrolled',
      securityCapabilities: ['Domain Joined', 'BitLocker Enabled', 'Remote Logout'],
      linkedTickets: ['TKT-1002'],
      wipeRequest: null,
      activityHistory: [
        { time: '2026-12-18 07:55 AM', event: 'Reception Portal session started by Elena Rostova' }
      ]
    },
    {
      id: 'DEV-003',
      name: 'Doctor Mobile (iOS)',
      type: 'Mobile',
      os: 'iOS 18.1',
      associatedUser: 'Dr. Sarah Bennett (MED-DOC-001)',
      department: 'Internal Medicine',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      enrollmentDate: '2026-03-04',
      lastActive: '2026-12-17 06:18 PM',
      status: 'Suspended',
      sessionStatus: 'Terminated',
      enrollmentStatus: 'Enrolled',
      securityCapabilities: ['MDM Managed', 'Biometric Lock', 'Remote Logout', 'Remote Wipe'],
      linkedTickets: ['TKT-1001'],
      wipeRequest: null,
      activityHistory: [
        { time: '2026-12-17 06:18 PM', event: 'Session suspended due to account lockout' }
      ]
    },
    {
      id: 'DEV-004',
      name: 'Laboratory Workstation 02',
      type: 'Workstation',
      os: 'Windows 11 Pro',
      associatedUser: 'Dr. Marcus Vance (MED-LAB-001)',
      department: 'Clinical Pathology',
      facilityId: 'st-jude',
      facility: 'St. Jude Medical Center',
      enrollmentDate: '2026-02-08',
      lastActive: '2026-12-18 10:45 AM',
      status: 'Active',
      sessionStatus: 'Active Session',
      enrollmentStatus: 'Enrolled',
      securityCapabilities: ['Domain Joined', 'BitLocker Enabled', 'Remote Logout'],
      linkedTickets: ['TKT-1003'],
      wipeRequest: null,
      activityHistory: [
        { time: '2026-12-18 08:10 AM', event: 'Laboratory Portal session active' }
      ]
    },
    {
      id: 'DEV-005',
      name: 'Pharmacy Desktop 01',
      type: 'Desktop',
      os: 'Windows 11 Enterprise',
      associatedUser: "Liam O'Connor (MED-PHM-001)",
      department: 'Outpatient Pharmacy',
      facilityId: 'hope-valley',
      facility: 'Hope Valley Clinic',
      enrollmentDate: '2026-05-22',
      lastActive: '2026-12-16 05:22 PM',
      status: 'Active',
      sessionStatus: 'Signed Out',
      enrollmentStatus: 'Enrolled',
      securityCapabilities: ['Domain Joined', 'Encrypted Disk', 'Remote Logout'],
      linkedTickets: ['TKT-1004'],
      wipeRequest: null,
      activityHistory: [
        { time: '2026-12-16 05:22 PM', event: 'Session signed out cleanly' }
      ]
    }
  ];

  const INTEGRATIONS = [
    { id: 'INT-01', name: 'Quest Diagnostics LIS', connectedSystem: 'External Lab System', type: 'HL7 v2 / FHIR', status: 'Degraded', lastSuccess: '2026-12-18 06:58 AM', failedRequests: 3, lastCheck: '2026-12-18 11:20 AM', linkedTicket: 'TKT-1003' },
    { id: 'INT-02', name: 'MedPay Card Gateway', connectedSystem: 'Payment Processor', type: 'REST HTTPS', status: 'Operational', lastSuccess: '2026-12-18 11:19 AM', failedRequests: 0, lastCheck: '2026-12-18 11:20 AM', linkedTicket: 'TKT-1006' },
    { id: 'INT-03', name: 'Twilio Healthcare SMS', connectedSystem: 'SMS OTP Carrier', type: 'REST Webhook', status: 'Degraded', lastSuccess: '2026-12-18 07:30 AM', failedRequests: 14, lastCheck: '2026-12-18 11:20 AM', linkedTicket: 'TKT-1004' },
    { id: 'INT-04', name: 'SendGrid Clinical Mail', connectedSystem: 'SMTP Relay', type: 'SMTP / TLS', status: 'Operational', lastSuccess: '2026-12-18 11:18 AM', failedRequests: 0, lastCheck: '2026-12-18 11:20 AM', linkedTicket: '' }
  ];

  const HL7_QUEUE = [
    { id: 'MSG-7701', type: 'ORU^R01 (Lab Result Metadata)', source: 'Quest LIS', destination: 'MEDORA Lab Service', receivedAt: '2026-12-18 07:12 AM', status: 'Failed', errorSummary: 'TLS handshake timeout (payload redacted for clinical privacy)', linkedTicket: 'TKT-1003' },
    { id: 'MSG-7702', type: 'ADT^A04 (Registration Sync)', source: 'Reception Portal', destination: 'SJMC Master Index', receivedAt: '2026-12-18 11:10 AM', status: 'Processed', errorSummary: 'None', linkedTicket: '' },
    { id: 'MSG-7703', type: 'ORM^O01 (Order Dispatch)', source: 'Doctor Portal', destination: 'Quest LIS', receivedAt: '2026-12-18 11:14 AM', status: 'Queued', errorSummary: 'Awaiting retry window', linkedTicket: '' }
  ];

  const BACKUP_JOBS = [
    { id: 'BKP-JOB-01', name: 'Primary Clinical DB Incremental', type: 'Incremental', schedule: 'Daily 02:00 AM', lastSuccess: '2026-12-17 02:14 AM', nextBackup: '2026-12-19 02:00 AM', size: '48.2 GB', status: 'Failed', linkedTicket: 'TKT-1007' },
    { id: 'BKP-JOB-02', name: 'Identity & Audit Ledger Full', type: 'Full Snapshot', schedule: 'Weekly Sun 01:00 AM', lastSuccess: '2026-12-13 01:22 AM', nextBackup: '2026-12-20 01:00 AM', size: '112.6 GB', status: 'Operational', linkedTicket: '' },
    { id: 'BKP-JOB-03', name: 'Document & Attachment Vault', type: 'Incremental', schedule: 'Daily 03:30 AM', lastSuccess: '2026-12-18 03:45 AM', nextBackup: '2026-12-19 03:30 AM', size: '19.4 GB', status: 'Operational', linkedTicket: '' }
  ];

  const RESTORE_TESTS = [
    { id: 'RST-01', backupRef: 'BKP-20261213-01', testDate: '2026-12-14', testedBy: 'Kenji Sato (MED-INF-003)', duration: '18m 42s', result: 'Passed', notes: 'Checksum and schema integrity verified in isolated staging.' },
    { id: 'RST-02', backupRef: 'BKP-20261206-01', testDate: '2026-12-07', testedBy: 'Kenji Sato (MED-INF-003)', duration: '19m 10s', result: 'Passed', notes: 'Full point-in-time recovery drill completed.' }
  ];

  const BACKUP_HISTORY = [
    { id: 'BKP-20261218-02', type: 'Incremental', startedAt: '2026-12-18 02:00 AM', completedAt: '2026-12-18 02:18 AM', duration: '18m', status: 'Failed', errorDetails: 'Snapshot staging volume quota exceeded (94%)' },
    { id: 'BKP-20261218-03', type: 'Incremental', startedAt: '2026-12-18 03:30 AM', completedAt: '2026-12-18 03:45 AM', duration: '15m', status: 'Completed', errorDetails: 'None' },
    { id: 'BKP-20261217-02', type: 'Incremental', startedAt: '2026-12-17 02:00 AM', completedAt: '2026-12-17 02:14 AM', duration: '14m', status: 'Completed', errorDetails: 'None' }
  ];

  const AUDIT_LOGS = [
    { id: 'AUD-5001', staffName: 'Alex Morgan', staffId: 'MED-PSUP-001', action: 'Ticket Escalation', target: 'TKT-1002 (St. Jude Reception)', ticketId: 'TKT-1002', timestamp: '2026-12-18 08:02 AM', outcome: 'Success' },
    { id: 'AUD-5002', staffName: 'Alex Morgan', staffId: 'MED-PSUP-001', action: 'Alert Acknowledgment', target: 'ALT-2003 (Appointment API)', ticketId: 'TKT-1002', timestamp: '2026-12-18 07:55 AM', outcome: 'Success' },
    { id: 'AUD-5003', staffName: 'Priya Nair', staffId: 'MED-PSUP-004', action: 'MFA Reset (Simulated)', target: 'Dr. Marcus Vance (MED-LAB-001)', ticketId: 'TKT-0998', timestamp: '2026-12-17 04:45 PM', outcome: 'Success' },
    { id: 'AUD-5004', staffName: 'Alex Morgan', staffId: 'MED-PSUP-001', action: 'Remote Wipe Requested (Simulated)', target: 'DEV-001 (Nursing Tablet 3B)', ticketId: 'TKT-1005', timestamp: '2026-12-18 07:05 AM', outcome: 'Pending Authorization' }
  ];

  const LOGIN_HISTORY = [
    { userId: 'MED-PSUP-001 (Alex Morgan)', date: '2026-12-18 08:42 AM', result: 'Success (MFA Verified)', device: 'Support Workstation 01', sessionStatus: 'Active', securityInfo: 'IP 10.10.4.22 · Trusted' },
    { userId: 'MED-DOC-001 (Dr. Sarah Bennett)', date: '2026-12-17 06:18 PM', result: 'Failed (Account Locked)', device: 'Doctor Mobile (iOS)', sessionStatus: 'Suspended', securityInfo: '5 consecutive invalid passwords' },
    { userId: "MED-PHM-001 (Liam O'Connor)", date: '2026-12-16 05:22 PM', result: 'Failed (OTP Timeout)', device: 'Pharmacy Desktop 01', sessionStatus: 'Locked', securityInfo: '6 failed login attempts' }
  ];

  const CONFIG_CHANGES = [
    { id: 'CFG-301', name: 'SLA Critical Response Target', changedBy: 'Julian Mercer (MED-CMP-001)', date: '2026-12-10 11:00 AM', summary: 'Set demonstration critical response target to 30 minutes', authRef: 'CHG-2026-114', outcome: 'Applied' },
    { id: 'CFG-302', name: 'Mandatory MFA Policy', changedBy: 'Devon Brooks (MED-SEC-002)', date: '2026-11-28 02:15 PM', summary: 'Enforced mandatory MFA for all Platform Support & Clinical staff', authRef: 'SEC-2026-089', outcome: 'Applied' }
  ];

  const FAQS = [
    { q: 'Why cannot Platform Support disable MFA or view user passwords?', a: 'MEDORA security policy enforces mandatory MFA for all staff accounts. Passwords are never stored or displayed in plaintext; support officers must initiate a simulated secure recovery flow after identity verification.' },
    { q: 'How does Remote Wipe authorization work for missing devices?', a: 'Remote wipe is a restricted security action. A support officer submits a wipe request with a reason and linked ticket, and authorization must be recorded and confirmed before simulated execution.' },
    { q: 'Can Platform Support edit patient records, lab results, or billing invoices?', a: 'No. Platform Support is strictly a technical support role. Clinical records, prescriptions, lab results, and financial billing records are inaccessible and read-protected.' }
  ];

  return {
    FACILITIES,
    DEFAULT_PROFILE,
    TEAMS,
    TEAM_STAFF_MAP,
    TEAM_MEMBERS,
    USERS,
    RECOVERY_REQUESTS,
    RECOVERY_HISTORY,
    TICKETS,
    ALERTS,
    SERVICES,
    APIS,
    DATABASES,
    BACKGROUND_JOBS,
    ERROR_LOGS,
    DEVICES,
    INTEGRATIONS,
    HL7_QUEUE,
    BACKUP_JOBS,
    RESTORE_TESTS,
    BACKUP_HISTORY,
    AUDIT_LOGS,
    LOGIN_HISTORY,
    CONFIG_CHANGES,
    FAQS
  };
})();
