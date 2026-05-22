/**
 * Child/Resident Controller
 * @module controllers/childController
 * @description Resident management with age calculation and document tracking
 */

const { pool } = require('../config/database');
const { createController } = require('./baseController');
const { calculateAge, generateId, mapRow } = require('../utils/helpers');
const { ApiError } = require('../middleware/errorHandler');
const { PHASE_REQUIREMENTS } = require('../utils/constants');

const baseController = createController('children');

/**
 * Create new child/resident record
 * @async
 */
async function create(req, res, next) {
  try {
    // Calculate age from birthDate if provided
    if (req.body.birthDate && !req.body.age) {
      req.body.age = calculateAge(req.body.birthDate);
    }

    // Set default values
    if (!req.body.status) req.body.status = 'Active';
    if (!req.body.casePhase) req.body.casePhase = 'Admission';
    if (!req.body.documentsComplete) req.body.documentsComplete = false;

    // We need the generated child ID, so intercept the response
    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      res.json = originalJson; // restore
      if (body && body.success && body.data && body.data.id) {
        const childId = body.data.id;
        const phase = body.data.casePhase || 'Admission';
        try {
          // Generate phase ID
          const [existingPhases] = await pool.query('SELECT id FROM phaseProgress');
          const phaseId = generateId('PHS', existingPhases.map(r => ({ id: r.id })));
          // Get required tasks for this phase
          const req_ = PHASE_REQUIREMENTS[phase];
          const tasksRequired = JSON.stringify(req_ ? req_.requiredTasks : []);
          await pool.query(
            `INSERT INTO phaseProgress (id, residentId, phaseName, enteredAt, isCurrent, tasksRequired, tasksCompleted, enteredBy, createdBy)
             VALUES (?, ?, ?, CURDATE(), 1, ?, '[]', ?, ?)`,
            [phaseId, childId, phase, tasksRequired, 'System', 'System']
          );
        } catch (e) {
          console.error('Failed to create initial phaseProgress:', e.message);
        }
      }
      return originalJson(body);
    };

    await baseController.create(req, res, next);
  } catch (error) {
    next(error);
  }
}

/**
 * Get child by ID with full details
 * @async
 */
async function getById(req, res, next) {
  try {
    const { id } = req.params;
    
    // Get child data
    const [rows] = await pool.query(
      'SELECT * FROM children WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      throw new ApiError(404, 'Child not found');
    }

    const child = rows[0];
    
    // Recalculate age
    if (child.birthDate) {
      child.age = calculateAge(child.birthDate);
    }

    // Get related records
    const [violations] = await pool.query(
      'SELECT * FROM violations WHERE residentId = ? ORDER BY date DESC',
      [id]
    );

    const [healthRecords] = await pool.query(
      'SELECT * FROM healthRecords WHERE residentId = ? ORDER BY date DESC',
      [id]
    );

    const [documents] = await pool.query(
      'SELECT * FROM documents WHERE residentId = ? ORDER BY createdAt DESC',
      [id]
    );

    const [phaseProgress] = await pool.query(
      'SELECT * FROM phaseProgress WHERE residentId = ? ORDER BY enteredAt ASC',
      [id]
    );

    res.json({
      success: true,
      data: {
        ...child,
        violations,
        healthRecords,
        documents,
        phaseProgress,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get all children with document status
 * @async
 */
async function getAll(req, res, next) {
  try {
    const { status, casePhase, documentsComplete } = req.query;
    let query = 'SELECT * FROM children WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (casePhase) {
      query += ' AND casePhase = ?';
      params.push(casePhase);
    }

    if (documentsComplete !== undefined) {
      query += ' AND documentsComplete = ?';
      params.push(documentsComplete === 'true');
    }

    query += ' ORDER BY createdAt ASC';

    const [rows] = await pool.query(query, params);

    // Calculate age for each child
    const children = rows.map(child => ({
      ...child,
      age: child.birthDate ? calculateAge(child.birthDate) : child.age,
    }));

    res.json({
      success: true,
      data: children,
      count: children.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update child record with age recalculation
 * @async
 */
async function update(req, res, next) {
  try {
    // Recalculate age if birthDate changed
    if (req.body.birthDate) {
      req.body.age = calculateAge(req.body.birthDate);
    }

    await baseController.update(req, res, next);
  } catch (error) {
    next(error);
  }
}

/**
 * Get children with incomplete documents
 * @async
 */
async function getIncompleteDocuments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM documents d WHERE d.residentId = c.id AND d.status = 'Approved') as approvedDocs
      FROM children c 
      WHERE c.documentsComplete = false OR c.documentsComplete IS NULL
      ORDER BY c.createdAt ASC`
    );

    res.json({
      success: true,
      data: rows,
      count: rows.length,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  getById,
  getAll,
  update,
  delete: baseController.delete,
  getIncompleteDocuments,
};
