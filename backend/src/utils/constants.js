/**
 * System Constants
 * @module utils/constants
 * @description Centralized constants for SCH-PATH system
 */

/**
 * Resource configurations for database operations
 * @constant {Object}
 */
const RESOURCES = {
  users: {
    prefix: 'U',
    orderBy: 'createdAt ASC',
    jsonFields: ['accessibleModules'],
    columns: ['id', 'username', 'password', 'role', 'accessibleModules', 'status', 'createdDate', 'createdBy', 'modifiedBy'],
  },
  children: {
    prefix: 'CH',
    orderBy: 'createdAt ASC',
    jsonFields: ['previousCases', 'documents', 'medicalRecords', 'behavioralLogs', 'assessments'],
    columns: ['id', 'name', 'age', 'gender', 'admissionDate', 'legalCategory', 'caseType', 'status', 'casePhase', 'isRepeatOffender', 'previousCaseDetails', 'previousCases', 'birthDate', 'address', 'documentsComplete', 'documents', 'medicalRecords', 'lastCheckup', 'notes', 'behaviorNotes', 'guardianName', 'guardianContact', 'behavioralLogs', 'assessments', 'createdBy', 'modifiedBy'],
  },
  staff: {
    prefix: 'ST',
    orderBy: 'createdAt ASC',
    jsonFields: ['documents'],
    columns: ['id', 'name', 'position', 'department', 'email', 'phone', 'status', 'joinDate', 'endDate', 'documents', 'createdBy', 'modifiedBy'],
  },
  activities: {
    prefix: 'ACT',
    orderBy: 'createdAt ASC',
    jsonFields: ['personInCharge', 'facilitators', 'participants', 'selectedResidentIds'],
    columns: ['id', 'title', 'date', 'time', 'type', 'category', 'location', 'status', 'description', 'notes', 'personInCharge', 'facilitators', 'participants', 'selectedResidentIds', 'createdBy', 'modifiedBy'],
  },
  assessments: {
    prefix: 'ASM',
    orderBy: 'createdAt DESC',
    jsonFields: ['forResidents'],
    columns: ['id', 'title', 'date', 'time', 'type', 'assessor', 'status', 'forResidents', 'description', 'results', 'triggeredBy', 'createdBy', 'modifiedBy'],
  },
  reports: {
    prefix: 'REP',
    orderBy: 'createdAt DESC',
    jsonFields: ['summary'],
    columns: ['id', 'title', 'type', 'date', 'generatedBy', 'status', 'summary', 'createdBy', 'modifiedBy'],
  },
  healthRecords: {
    prefix: 'HLT',
    orderBy: 'createdAt DESC',
    jsonFields: [],
    columns: ['id', 'residentId', 'residentName', 'recordType', 'date', 'assessmentType', 'findings', 'allergies', 'conditions', 'status', 'recordedBy', 'bloodPressure', 'temperature', 'weight', 'height', 'pulse', 'medicationName', 'dosage', 'frequency', 'prescribedBy', 'createdBy', 'modifiedBy'],
  },
  activityEvaluations: {
    prefix: 'EVAL',
    orderBy: 'createdAt DESC',
    jsonFields: [],
    columns: ['id', 'activityId', 'residentId', 'residentName', 'rating', 'remarks', 'dateEvaluated', 'createdBy', 'modifiedBy'],
  },
  violations: {
    prefix: 'VIO',
    orderBy: 'createdAt DESC',
    jsonFields: [],
    columns: ['id', 'residentId', 'date', 'type', 'description', 'severity', 'points', 'location', 'witnesses', 'reportedBy', 'reviewedBy', 'actionTaken', 'status', 'requiresAssessment', 'assessmentTriggered', 'createdBy', 'modifiedBy'],
  },
  alerts: {
    prefix: 'ALR',
    orderBy: 'createdAt DESC',
    jsonFields: [],
    columns: ['id', 'residentId', 'type', 'title', 'message', 'priority', 'isRead', 'readBy', 'readAt', 'actionRequired', 'actionTaken', 'relatedRecordType', 'relatedRecordId', 'createdBy', 'modifiedBy'],
  },
  courtRecords: {
    prefix: 'CRT',
    orderBy: 'hearingDate ASC',
    jsonFields: [],
    columns: ['id', 'residentId', 'caseNumber', 'courtName', 'judge', 'prosecutor', 'publicAttorney', 'hearingType', 'hearingDate', 'hearingTime', 'courtOrder', 'nextHearingDate', 'status', 'notes', 'createdBy', 'modifiedBy'],
  },
  phaseProgress: {
    prefix: 'PHS',
    orderBy: 'enteredAt ASC',
    jsonFields: ['tasksRequired', 'tasksCompleted'],
    columns: ['id', 'residentId', 'phaseName', 'enteredAt', 'completedAt', 'tasksRequired', 'tasksCompleted', 'notes', 'enteredBy', 'completedBy', 'isCurrent', 'createdBy', 'modifiedBy'],
  },
  documents: {
    prefix: 'DOC',
    orderBy: 'createdAt DESC',
    jsonFields: [],
    columns: ['id', 'residentId', 'staffId', 'title', 'type', 'category', 'description', 'fileName', 'fileSize', 'filePath', 'fileData', 'fileType', 'status', 'phase', 'requiredFor', 'submittedBy', 'submittedAt', 'uploadedBy', 'uploadedAt', 'reviewedBy', 'reviewedAt', 'approvedBy', 'approvedAt', 'rejectionReason', 'notes', 'createdBy', 'modifiedBy'],
  },
};

/**
 * Violation severity mapping with points
 * @constant {Object}
 */
const VIOLATION_SEVERITY = {
  Critical: { points: 5, label: 'Critical' },
  Major: { points: 3, label: 'Major' },
  Minor: { points: 1, label: 'Minor' },
};

/**
 * Assessment types for violation auto-creation
 * @constant {Object}
 */
const ASSESSMENT_TYPES = {
  VIOLENT: { type: 'Psychological', assessor: 'Psychologist', title: 'Crisis Intervention Assessment' },
  BEHAVIORAL: { type: 'Behavioral', assessor: 'Social Worker', title: 'Behavioral Assessment' },
  MEDICAL: { type: 'Medical', assessor: 'Nurse', title: 'Medical Assessment' },
  GENERAL: { type: 'Psychological', assessor: 'Psychologist', title: 'Psychological Assessment' },
};

/**
 * User roles in the system
 * @constant {Array<string>}
 */
const USER_ROLES = ['centerhead', 'socialworker', 'psychologist', 'nurse', 'educator'];

/**
 * Case phases
 * @constant {Array<string>}
 */
const CASE_PHASES = [
  'Admission',
  'Orientation',
  'Observation',
  'Rehabilitation',
  'Pre-integration',
  'Reintegration',
  'Termination',
];

/**
 * Per-phase requirements (documents + tasks/checklist)
 * Observation phase uses checklist only (no required documents)
 * @constant {Object}
 */
const PHASE_REQUIREMENTS = {
  Admission: {
    requiredDocuments: [
      'Admission Slip',
      'Intake Baseline Data',
      'Birth Certificate',
      'Court Commitment Order',
    ],
    requiredTasks: [
      'Complete intake interview',
      'Assign room/dormitory',
      'Orient guardian on facility rules',
    ],
  },
  Orientation: {
    requiredDocuments: [
      'Kasunduan (Behavioral Agreement)',
      'Child Needs Assessment Form',
    ],
    requiredTasks: [
      'Orient resident on facility rules',
      'Introduce resident to staff',
      'Complete facility tour',
    ],
  },
  Observation: {
    requiredDocuments: [],
    requiredTasks: [
      'Conduct initial behavioral observation (Week 1)',
      'Conduct mid-period behavioral observation (Week 2)',
      'Conduct final behavioral observation (Week 3)',
      'Complete 30-day observation summary',
      'Psychologist initial interview completed',
    ],
  },
  Rehabilitation: {
    requiredDocuments: [
      'CANS Assessment Report',
      'Individual Treatment Plan (ITP)',
      'Psychological Assessment Report',
      'Health Record Form',
    ],
    requiredTasks: [
      'ITP reviewed and signed by resident',
      'ITP reviewed and signed by guardian',
      'Enrolled in rehabilitation activities',
      'Initial case conference completed',
    ],
  },
  'Pre-integration': {
    requiredDocuments: [
      'Progress Report',
      'Updated Psychological Assessment',
      'Family Assessment Report',
      'Reintegration Plan',
    ],
    requiredTasks: [
      'Family visit conducted',
      'Community assessment completed',
      'Pre-discharge case conference held',
      'School/work placement identified',
    ],
  },
  Reintegration: {
    requiredDocuments: [
      'Discharge Summary',
      'After-Care Plan',
      'Home Visit Report',
    ],
    requiredTasks: [
      'Discharge clearance from psychologist',
      'Discharge clearance from nurse',
      'Guardian notified and present for discharge',
      'After-care support arranged',
    ],
  },
  Termination: {
    requiredDocuments: [
      'Terminal Report',
      'Case Closure Summary',
    ],
    requiredTasks: [
      'All documents filed and archived',
      'Case formally closed in system',
      'Follow-up schedule set',
    ],
  },
};

/**
 * Role-based document upload permissions
 * Maps document types to the roles allowed to upload them
 * @constant {Object}
 */
const DOCUMENT_ROLE_PERMISSIONS = {
  'Psychological Assessment Report':  ['psychologist', 'centerhead'],
  'CANS Assessment Report':           ['psychologist', 'centerhead'],
  'Updated Psychological Assessment': ['psychologist', 'centerhead'],
  'Mental Health Report':             ['psychologist', 'centerhead'],
  'Health Record Form':               ['nurse', 'centerhead'],
  'Medical Certificate':              ['nurse', 'centerhead'],
  'Medical Clearance':                ['nurse', 'centerhead'],
  'Court Commitment Order':           ['socialworker', 'centerhead'],
  'Case Study Report':                ['socialworker', 'centerhead'],
  'Family Assessment Report':         ['socialworker', 'centerhead'],
  'Home Visit Report':                ['socialworker', 'centerhead'],
  'Reintegration Plan':               ['socialworker', 'psychologist', 'centerhead'],
  'Individual Treatment Plan (ITP)':  ['socialworker', 'psychologist', 'centerhead'],
  'Discharge Summary':                ['socialworker', 'centerhead'],
  'After-Care Plan':                  ['socialworker', 'psychologist', 'centerhead'],
  'Progress Report':                  ['socialworker', 'psychologist', 'nurse', 'educator', 'centerhead'],
  'Admission Slip':                   ['socialworker', 'centerhead'],
  'Intake Baseline Data':             ['socialworker', 'centerhead'],
  'Birth Certificate':                ['socialworker', 'centerhead'],
  'Kasunduan (Behavioral Agreement)': ['socialworker', 'centerhead'],
  'Child Needs Assessment Form':      ['socialworker', 'psychologist', 'centerhead'],
  'Terminal Report':                  ['socialworker', 'centerhead'],
  'Case Closure Summary':             ['socialworker', 'centerhead'],
  'Educator Report':                  ['educator', 'centerhead'],
  'Academic Progress Report':         ['educator', 'centerhead'],
};

/**
 * Violation → Assessment → Intervention decision matrix
 * Maps violation type keywords to automated actions
 * @constant {Array<Object>}
 */
const VIOLATION_MATRIX = [
  {
    id: 'VM001',
    keywords: ['fight', 'assault', 'aggress', 'violence', 'attack', 'harm', 'weapon'],
    severity: ['Major', 'Critical'],
    autoAssessment: { type: 'Psychological', assessor: 'Psychologist', title: 'Crisis Intervention Assessment' },
    intervention: 'Immediate psychological crisis intervention; isolate from peers; notify center head',
    escalate: true,
  },
  {
    id: 'VM002',
    keywords: ['drug', 'substance', 'alcohol', 'inhale', 'sniff'],
    severity: ['Critical'],
    autoAssessment: { type: 'Medical', assessor: 'Nurse', title: 'Substance Use Medical Assessment' },
    intervention: 'Medical assessment required; substance abuse counseling; notify psychologist and center head',
    escalate: true,
  },
  {
    id: 'VM003',
    keywords: ['escape', 'runaway', 'absent without leave', 'awol'],
    severity: ['Major', 'Critical'],
    autoAssessment: { type: 'Psychological', assessor: 'Psychologist', title: 'Risk & Safety Assessment' },
    intervention: 'Risk and safety assessment; review living arrangements; notify guardian and court',
    escalate: true,
  },
  {
    id: 'VM004',
    keywords: ['theft', 'steal', 'stolen', 'robbery'],
    severity: ['Major'],
    autoAssessment: { type: 'Behavioral', assessor: 'Social Worker', title: 'Behavioral Assessment' },
    intervention: 'Restitution plan; behavioral counseling; guardian notification',
    escalate: false,
  },
  {
    id: 'VM005',
    keywords: ['bully', 'harass', 'intimidate', 'threaten'],
    severity: ['Minor', 'Major'],
    autoAssessment: { type: 'Behavioral', assessor: 'Social Worker', title: 'Behavioral Assessment' },
    intervention: 'Mediation session; behavioral contract; monitor for recurrence',
    escalate: false,
  },
  {
    id: 'VM006',
    keywords: ['disrespect', 'defiance', 'insubordination', 'attitude', 'conduct'],
    severity: ['Minor'],
    autoAssessment: { type: 'Behavioral', assessor: 'Social Worker', title: 'Behavioral Assessment' },
    intervention: 'Counseling session; review behavioral plan; document incident',
    escalate: false,
  },
  {
    id: 'VM007',
    keywords: ['property', 'damage', 'destroy', 'vandal'],
    severity: ['Minor', 'Major'],
    autoAssessment: { type: 'Behavioral', assessor: 'Social Worker', title: 'Behavioral Assessment' },
    intervention: 'Restitution; community service within facility; guardian notification',
    escalate: false,
  },
];

/**
 * Resident status color thresholds based on violation points
 * @constant {Object}
 */
const RESIDENT_STATUS_THRESHOLDS = {
  GOOD:     { min: 0,  max: 2,  color: 'green',  label: 'Good Standing' },
  MODERATE: { min: 3,  max: 5,  color: 'yellow', label: 'Moderate Risk' },
  SEVERE:   { min: 6,  max: 9,  color: 'orange', label: 'Severe Risk' },
  CRITICAL: { min: 10, max: Infinity, color: 'red', label: 'Critical' },
};

module.exports = {
  RESOURCES,
  VIOLATION_SEVERITY,
  ASSESSMENT_TYPES,
  USER_ROLES,
  CASE_PHASES,
  PHASE_REQUIREMENTS,
  DOCUMENT_ROLE_PERMISSIONS,
  VIOLATION_MATRIX,
  RESIDENT_STATUS_THRESHOLDS,
};
