/**
 * Violation Controller
 * @module controllers/violationController
 * @description Violation logging with automated alerts and assessment creation
 */

const { pool } = require('../config/database');
const { createController } = require('./baseController');
const { generateId, mapRow } = require('../utils/helpers');
const { RESOURCES, ASSESSMENT_TYPES, VIOLATION_SEVERITY, VIOLATION_MATRIX } = require('../utils/constants');
const { ApiError } = require('../middleware/errorHandler');

const baseController = createController('violations');

/**
 * Get assessment type based on violation
 * @param {string} violationType - Type of violation
 * @returns {Object} Assessment configuration
 */
function getAssessmentType(violationType) {
  const lower = violationType.toLowerCase();
  
  if (lower.includes('fight') || lower.includes('assault') || lower.includes('aggress') || 
      lower.includes('violence') || lower.includes('attack') || lower.includes('harm')) {
    return ASSESSMENT_TYPES.VIOLENT;
  }
  
  if (lower.includes('substance') || lower.includes('drug') || lower.includes('alcohol') || 
      lower.includes('medical') || lower.includes('health')) {
    return ASSESSMENT_TYPES.MEDICAL;
  }
  
  if (lower.includes('behavior') || lower.includes('conduct') || lower.includes('attitude')) {
    return ASSESSMENT_TYPES.BEHAVIORAL;
  }
  
  return ASSESSMENT_TYPES.GENERAL;
}

/**
 * Get total violation points for resident
 * @async
 * @param {string} residentId - Resident ID
 * @returns {Promise<number>} Total points
 */
async function getResidentViolationPoints(residentId) {
  const [rows] = await pool.query(
    'SELECT SUM(points) as total FROM violations WHERE residentId = ? AND status != ?',
    [residentId, 'Dismissed']
  );
  return rows[0]?.total || 0;
}

/**
 * Auto-create assessment for violation
 * @async
 * @param {Object} violation - Violation data
 * @param {string} residentName - Resident name
 * @returns {Promise<Object|null>} Created assessment or null
 */
async function autoCreateAssessment(violation, residentName) {
  if (!violation.requiresAssessment || violation.assessmentTriggered) {
    return null;
  }

  const assessmentConfig = getAssessmentType(violation.type);
  
  const [existing] = await pool.query('SELECT id FROM assessments');
  const newId = generateId('ASM', existing.map(r => ({ id: r.id })));

  // Find next available time slot to prevent overlap
  const scheduleDate = new Date().toISOString().split('T')[0];
  const TIME_SLOTS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  const [existingOnDate] = await pool.query(
    'SELECT time FROM assessments WHERE date = ? AND status = ?',
    [scheduleDate, 'Scheduled']
  );
  const usedTimes = existingOnDate.map(r => r.time);
  const availableTime = TIME_SLOTS.find(t => !usedTimes.includes(t)) || '09:00';

  const assessmentData = {
    id: newId,
    title: assessmentConfig.title,
    date: scheduleDate,
    time: availableTime,
    type: assessmentConfig.type,
    assessor: assessmentConfig.assessor,
    status: 'Scheduled',
    forResidents: JSON.stringify([{ id: violation.residentId, name: residentName }]),
    description: `Auto-triggered assessment due to violation: ${violation.type}`,
    triggeredBy: `Violation: ${violation.type}`,
    createdBy: 'System',
    modifiedBy: 'System',
  };

  const columns = Object.keys(assessmentData);
  const placeholders = columns.map(() => '?').join(', ');
  
  await pool.query(
    `INSERT INTO assessments (${columns.join(', ')}) VALUES (${placeholders})`,
    Object.values(assessmentData)
  );

  // Mark violation as assessment triggered
  await pool.query(
    'UPDATE violations SET assessmentTriggered = ? WHERE id = ?',
    [true, violation.id]
  );

  return assessmentData;
}

/**
 * Auto-create alerts for violation
 * @async
 * @param {Object} violation - Violation data
 * @param {string} residentName - Resident name
 * @returns {Promise<Array>} Created alerts
 */
async function autoCreateAlerts(violation, residentName) {
  const alerts = [];
  const totalPoints = await getResidentViolationPoints(violation.residentId);

  // Alert 1: New violation logged
  alerts.push({
    residentId: violation.residentId,
    type: 'New Violation',
    title: `New ${violation.severity} Violation Logged`,
    message: `${residentName} has been reported for ${violation.type}. Total points: ${totalPoints}`,
    priority: violation.severity === 'Critical' ? 'Urgent' : violation.severity === 'Major' ? 'High' : 'Medium',
    actionRequired: violation.requiresAssessment ? `Schedule ${violation.type} assessment` : 'Review and take appropriate action',
    relatedRecordType: 'violations',
    relatedRecordId: violation.id,
    isRead: false,
    createdBy: 'System',
    modifiedBy: 'System',
  });

  // Alert 2: Threshold reached (5 points)
  if (totalPoints >= 5 && totalPoints < 10) {
    alerts.push({
      residentId: violation.residentId,
      type: 'Violation Threshold',
      title: 'Violation Points Threshold Reached',
      message: `${residentName} has accumulated ${totalPoints} violation points. Intervention required.`,
      priority: 'High',
      actionRequired: 'Conduct behavioral assessment and intervention planning',
      relatedRecordType: 'violations',
      relatedRecordId: violation.id,
      isRead: false,
      createdBy: 'System',
      modifiedBy: 'System',
    });
  }

  // Alert 3: Critical threshold (10+ points)
  if (totalPoints >= 10) {
    alerts.push({
      residentId: violation.residentId,
      type: 'Critical Violation Level',
      title: 'URGENT: Critical Violation Points Accumulated',
      message: `${residentName} has reached ${totalPoints} violation points. Immediate disciplinary committee review required.`,
      priority: 'Urgent',
      actionRequired: 'Convene disciplinary committee immediately',
      relatedRecordType: 'violations',
      relatedRecordId: violation.id,
      isRead: false,
      createdBy: 'System',
      modifiedBy: 'System',
    });
  }

  // Alert 4: Critical severity incident
  if (violation.severity === 'Critical') {
    alerts.push({
      residentId: violation.residentId,
      type: 'Critical Incident',
      title: 'Critical Incident Reported',
      message: `A critical incident involving ${residentName} has been reported: ${violation.description || violation.type}`,
      priority: 'Urgent',
      actionRequired: 'Immediate supervisor review and incident documentation',
      relatedRecordType: 'violations',
      relatedRecordId: violation.id,
      isRead: false,
      createdBy: 'System',
      modifiedBy: 'System',
    });
  }

  // Create alerts in database
  const createdAlerts = [];
  const [existingAlerts] = await pool.query('SELECT id FROM alerts');

  for (const alertData of alerts) {
    const alertId = generateId('ALR', existingAlerts.map(r => ({ id: r.id })));
    
    const columns = ['id', ...Object.keys(alertData)];
    const placeholders = columns.map(() => '?').join(', ');
    
    await pool.query(
      `INSERT INTO alerts (${columns.join(', ')}) VALUES (${placeholders})`,
      [alertId, ...Object.values(alertData)]
    );

    createdAlerts.push({ ...alertData, id: alertId });
  }

  return createdAlerts;
}

/**
 * Get resident name by ID
 * @async
 * @param {string} residentId - Resident ID
 * @returns {Promise<string>} Resident name
 */
async function getResidentName(residentId) {
  const [rows] = await pool.query(
    'SELECT name FROM children WHERE id = ?',
    [residentId]
  );
  return rows[0]?.name || 'Unknown';
}

/**
 * Create new violation with auto-alerts and assessment
 * @async
 */
async function create(req, res, next) {
  try {
    // Get resident name
    const residentName = await getResidentName(req.body.residentId);
    
    // Set default values
    if (!req.body.status) {
      req.body.status = 'Pending Review';
    }
    if (req.body.requiresAssessment === undefined) {
      req.body.requiresAssessment = req.body.severity === 'Critical' || req.body.severity === 'Major';
    }

    // Create violation using base controller
    const [existing] = await pool.query('SELECT id FROM violations');
    const newId = generateId('VIO', existing.map(r => ({ id: r.id })));

    const columns = ['id'];
    const values = [newId];
    const placeholders = ['?'];

    for (const col of RESOURCES.violations.columns) {
      if (col !== 'id' && col !== 'createdAt' && col !== 'updatedAt') {
        if (req.body[col] !== undefined) {
          columns.push(col);
          values.push(req.body[col]);
          placeholders.push('?');
        }
      }
    }

    // Add createdBy
    columns.push('createdBy');
    values.push(req.user?.username || 'System');
    placeholders.push('?');

    const query = `INSERT INTO violations (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`;
    await pool.query(query, values);

    // Fetch created violation
    const [rows] = await pool.query('SELECT * FROM violations WHERE id = ?', [newId]);
    const violation = mapRow('violations', rows[0]);

    // Auto-create assessment if required
    let assessment = null;
    if (violation.requiresAssessment) {
      assessment = await autoCreateAssessment(violation, residentName);
    }

    // Auto-create alerts
    const alerts = await autoCreateAlerts(violation, residentName);

    res.status(201).json({
      success: true,
      data: {
        ...violation,
        autoCreatedAssessment: assessment,
        autoCreatedAlerts: alerts,
      },
      message: 'Violation logged successfully',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get violation statistics for resident
 * @async
 */
async function getStats(req, res, next) {
  try {
    const { residentId } = req.params;
    
    const [rows] = await pool.query(
      `SELECT 
        COUNT(*) as totalViolations,
        SUM(points) as totalPoints,
        COUNT(CASE WHEN severity = 'Critical' THEN 1 END) as criticalCount,
        COUNT(CASE WHEN severity = 'Major' THEN 1 END) as majorCount,
        COUNT(CASE WHEN severity = 'Minor' THEN 1 END) as minorCount
      FROM violations 
      WHERE residentId = ? AND status != ?`,
      [residentId, 'Dismissed']
    );

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Psychologist reviews a violation — confirm/adjust severity, change status
 * @async
 */
async function review(req, res, next) {
  try {
    const { id } = req.params;
    const { severity, actionTaken, notes, status } = req.body || {};
    const reviewedBy = req.user?.username || 'System';

    const [rows] = await pool.query('SELECT * FROM violations WHERE id = ?', [id]);
    if (rows.length === 0) throw new ApiError(404, 'Violation not found');

    const current = rows[0];
    const newSeverity = severity || current.severity;
    const newPoints = VIOLATION_SEVERITY[newSeverity]?.points || current.points;
    const newStatus = status || 'Reviewed';

    await pool.query(
      `UPDATE violations SET severity = ?, points = ?, status = ?, reviewedBy = ?, actionTaken = COALESCE(?, actionTaken), modifiedBy = ? WHERE id = ?`,
      [newSeverity, newPoints, newStatus, reviewedBy, actionTaken || notes, reviewedBy, id]
    );

    const [updated] = await pool.query('SELECT * FROM violations WHERE id = ?', [id]);
    res.json({
      success: true,
      data: mapRow('violations', updated[0]),
      message: `Violation reviewed by ${reviewedBy}. Status: ${newStatus}.`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Return violation decision matrix
 * @async
 */
async function getMatrix(req, res, next) {
  try {
    res.json({ success: true, data: VIOLATION_MATRIX });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  getAll: baseController.getAll,
  getById: baseController.getById,
  update: baseController.update,
  delete: baseController.delete,
  getStats,
  review,
  getMatrix,
};
