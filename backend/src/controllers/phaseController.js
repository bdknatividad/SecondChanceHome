/**
 * Phase Progress Controller
 * @module controllers/phaseController
 * @description Phase progression tracking with strict validation
 */

const { pool } = require('../config/database');
const { createController } = require('./baseController');
const { generateId, mapRow } = require('../utils/helpers');
const { ApiError } = require('../middleware/errorHandler');
const { PHASE_REQUIREMENTS, CASE_PHASES, RESOURCES } = require('../utils/constants');

const baseController = createController('phaseProgress');

/**
 * Check if a phase's requirements are met for a resident
 * Returns { valid, missing: { documents[], tasks[] } }
 */
async function checkPhaseRequirements(residentId, phaseName, phaseProgressId) {
  const req = PHASE_REQUIREMENTS[phaseName];
  if (!req) return { valid: true, missing: { documents: [], tasks: [] } };

  const missing = { documents: [], tasks: [] };

  // Check required documents (must be Approved in documents table)
  if (req.requiredDocuments.length > 0) {
    const [docs] = await pool.query(
      `SELECT title, status FROM documents WHERE residentId = ? AND phase = ?`,
      [residentId, phaseName]
    );
    const approvedTitles = docs.filter(d => d.status === 'Approved').map(d => d.title);
    for (const required of req.requiredDocuments) {
      if (!approvedTitles.includes(required)) {
        missing.documents.push(required);
      }
    }
  }

  // Check required tasks (from phaseProgress.tasksCompleted)
  if (phaseProgressId && req.requiredTasks.length > 0) {
    const [rows] = await pool.query(
      'SELECT tasksCompleted FROM phaseProgress WHERE id = ?',
      [phaseProgressId]
    );
    let completed = [];
    if (rows.length > 0 && rows[0].tasksCompleted) {
      try {
        completed = JSON.parse(rows[0].tasksCompleted);
      } catch { completed = []; }
    }
    for (const task of req.requiredTasks) {
      if (!completed.includes(task)) {
        missing.tasks.push(task);
      }
    }
  } else if (req.requiredTasks.length > 0) {
    missing.tasks = [...req.requiredTasks];
  }

  return {
    valid: missing.documents.length === 0 && missing.tasks.length === 0,
    missing,
  };
}

/**
 * GET /api/phases/requirements
 * Return all phase requirements (for frontend to display)
 */
async function getRequirements(req, res, next) {
  try {
    res.json({ success: true, data: PHASE_REQUIREMENTS });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/phases/resident/:residentId
 */
async function getByResident(req, res, next) {
  try {
    const { residentId } = req.params;
    const [rows] = await pool.query(
      'SELECT * FROM phaseProgress WHERE residentId = ? ORDER BY enteredAt ASC',
      [residentId]
    );
    res.json({ success: true, data: rows.map(r => mapRow('phaseProgress', r)), count: rows.length });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/phases/resident/:residentId/current
 */
async function getCurrent(req, res, next) {
  try {
    const { residentId } = req.params;
    const [rows] = await pool.query(
      'SELECT * FROM phaseProgress WHERE residentId = ? AND isCurrent = 1 ORDER BY enteredAt DESC LIMIT 1',
      [residentId]
    );
    if (rows.length === 0) return res.json({ success: true, data: null });
    const phase = mapRow('phaseProgress', rows[0]);
    // Attach requirement status
    const { valid, missing } = await checkPhaseRequirements(residentId, phase.phaseName, phase.id);
    res.json({ success: true, data: { ...phase, requirementsMet: valid, missingRequirements: missing } });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/phases/:id/validate
 * Validate if a phase can be completed (dry-run check)
 */
async function validate(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM phaseProgress WHERE id = ?', [id]);
    if (rows.length === 0) throw new ApiError(404, 'Phase record not found');

    const phase = mapRow('phaseProgress', rows[0]);
    const { valid, missing } = await checkPhaseRequirements(phase.residentId, phase.phaseName, id);

    res.json({
      success: true,
      canAdvance: valid,
      phaseName: phase.phaseName,
      missingRequirements: missing,
      message: valid
        ? `All requirements for ${phase.phaseName} are met. Phase can be advanced.`
        : `Cannot advance: ${missing.documents.length} document(s) and ${missing.tasks.length} task(s) are incomplete.`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/phases/:id/complete
 * Complete current phase and start next one (BLOCKED if requirements not met)
 */
async function complete(req, res, next) {
  try {
    const { id } = req.params;
    const { completedBy, notes, force } = req.body || {};

    const [rows] = await pool.query('SELECT * FROM phaseProgress WHERE id = ?', [id]);
    if (rows.length === 0) throw new ApiError(404, 'Phase record not found');

    const phase = mapRow('phaseProgress', rows[0]);

    // Strict validation — block unless center head forces or all requirements met
    if (!force) {
      const { valid, missing } = await checkPhaseRequirements(phase.residentId, phase.phaseName, id);
      if (!valid) {
        return res.status(422).json({
          success: false,
          canAdvance: false,
          missingRequirements: missing,
          message: `Cannot advance: ${missing.documents.length} document(s) pending approval and ${missing.tasks.length} task(s) incomplete.`,
        });
      }
    }

    const completedAt = new Date().toISOString().split('T')[0];
    const completedByUser = completedBy || req.user?.username || 'System';

    // Mark current phase complete
    await pool.query(
      `UPDATE phaseProgress SET completedAt = ?, completedBy = ?, isCurrent = 0, notes = COALESCE(?, notes), modifiedBy = ? WHERE id = ?`,
      [completedAt, completedByUser, notes, completedByUser, id]
    );

    // Determine next phase
    const currentIndex = CASE_PHASES.indexOf(phase.phaseName);
    let nextPhase = null;
    if (currentIndex >= 0 && currentIndex < CASE_PHASES.length - 1) {
      nextPhase = CASE_PHASES[currentIndex + 1];

      // Create new phaseProgress record for next phase
      const [existing] = await pool.query('SELECT id FROM phaseProgress');
      const newId = generateId('PHS', existing.map(r => ({ id: r.id })));
      const nextReq = PHASE_REQUIREMENTS[nextPhase] || {};

      await pool.query(
        `INSERT INTO phaseProgress (id, residentId, phaseName, enteredAt, isCurrent, tasksRequired, tasksCompleted, enteredBy, createdBy) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`,
        [newId, phase.residentId, nextPhase, completedAt,
          JSON.stringify(nextReq.requiredTasks || []),
          JSON.stringify([]),
          completedByUser, completedByUser]
      );

      // Update child's casePhase
      await pool.query(
        'UPDATE children SET casePhase = ?, modifiedBy = ? WHERE id = ?',
        [nextPhase, completedByUser, phase.residentId]
      );
    }

    res.json({
      success: true,
      message: nextPhase
        ? `Phase "${phase.phaseName}" completed. Resident advanced to "${nextPhase}".`
        : `Phase "${phase.phaseName}" completed. Program concluded.`,
      nextPhase,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/phases/:id/task
 * Toggle a task as complete/incomplete on a phase
 */
async function toggleTask(req, res, next) {
  try {
    const { id } = req.params;
    const { task, completed } = req.body || {};

    const [rows] = await pool.query('SELECT tasksCompleted, tasksRequired FROM phaseProgress WHERE id = ?', [id]);
    if (rows.length === 0) throw new ApiError(404, 'Phase record not found');

    let tasksCompleted = [];
    try { tasksCompleted = JSON.parse(rows[0].tasksCompleted || '[]'); } catch { tasksCompleted = []; }

    if (completed && !tasksCompleted.includes(task)) {
      tasksCompleted.push(task);
    } else if (!completed) {
      tasksCompleted = tasksCompleted.filter(t => t !== task);
    }

    await pool.query(
      'UPDATE phaseProgress SET tasksCompleted = ?, modifiedBy = ? WHERE id = ?',
      [JSON.stringify(tasksCompleted), req.user?.username || 'System', id]
    );

    // Check if all tasks done
    let tasksRequired = [];
    try { tasksRequired = JSON.parse(rows[0].tasksRequired || '[]'); } catch { tasksRequired = []; }
    const allTasksDone = tasksRequired.every(t => tasksCompleted.includes(t));

    res.json({ success: true, tasksCompleted, allTasksDone });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAll: baseController.getAll,
  getById: baseController.getById,
  create: baseController.create,
  update: baseController.update,
  delete: baseController.delete,
  getRequirements,
  getByResident,
  getCurrent,
  complete,
  validate,
  toggleTask,
};
