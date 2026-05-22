/**
 * Child/Resident Routes
 * @module routes/childRoutes
 * @description Resident management endpoints
 */

const express = require('express');
const router = express.Router();
const childController = require('../controllers/childController');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/children
 * Get all children with optional filters
 */
router.get('/', asyncHandler(childController.getAll));

/**
 * GET /api/children/incomplete-documents
 * Get children with incomplete documents
 */
router.get('/incomplete-documents', asyncHandler(childController.getIncompleteDocuments));

/**
 * GET /api/children/:id
 * Get child by ID with full details
 */
router.get('/:id', asyncHandler(childController.getById));

/**
 * POST /api/children
 * Create new child record
 */
router.post('/', asyncHandler(childController.create));

/**
 * PUT /api/children/:id
 * Update child record
 */
router.put('/:id', asyncHandler(childController.update));

/**
 * DELETE /api/children/:id
 * Delete child record
 */
router.delete('/:id', asyncHandler(childController.delete));

module.exports = router;
