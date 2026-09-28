const express = require('express')
const { ExternalTraining, sequelize } = require('../models')
const { Op } = require('sequelize')
const router = express.Router()
const { authenticate } = require('../middleware/auth.middleware')
const { requirePermission } = require('../middleware')
const { validateZod } = require('../middleware/validateZod')
const { CreateExternalTrainingInput, UpdateExternalTrainingInput } = require('../schemas')
const { trainingService } = require('../services')
const { NotFoundError, ValidationError } = require('@aerospace/shared-utils')

/* GET /api/external-trainings */
router.get('/', authenticate, requirePermission('TRAINING_EXTERNAL_VIEW'), async (req, res, next) => {
  try {
    const { search, status, effectiveness, page, limit } = req.query
    const result = await trainingService.findAllExternalTrainings({
      search, status, effectiveness,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    })
    res.json({ success: true, message: 'External trainings fetched', data: result.data, total: result.total, page: result.page, limit: result.limit })
  } catch (e) { next(e) }
})

/* GET /api/external-trainings/:id */
router.get('/:id', authenticate, requirePermission('TRAINING_EXTERNAL_VIEW'), async (req, res, next) => {
  try {
    const record = await trainingService.findExternalTrainingById(req.params.id)
    res.json({ success: true, message: 'External training fetched', data: record })
  } catch (e) { next(e) }
})

/* POST /api/external-trainings */
router.post('/', authenticate, requirePermission('TRAINING_EXTERNAL_CREATE'), validateZod(CreateExternalTrainingInput), async (req, res, next) => {
  try {
    const created = await trainingService.createExternalTraining(req.body, { email: req.user?.email, userId: req.user?.id })
    res.status(201).json({ success: true, message: 'External training created', data: created })
  } catch (e) { next(e) }
})

/* PUT /api/external-trainings/:id */
router.put('/:id', authenticate, requirePermission('TRAINING_EXTERNAL_EDIT'), validateZod(UpdateExternalTrainingInput), async (req, res, next) => {
  try {
    const updated = await trainingService.updateExternalTraining(req.params.id, req.body, { email: req.user?.email, userId: req.user?.id })
    res.json({ success: true, message: 'External training updated', data: updated })
  } catch (e) { next(e) }
})

/* DELETE /api/external-trainings/:id */
router.delete('/:id', authenticate, requirePermission('TRAINING_EXTERNAL_DELETE'), async (req, res, next) => {
  try {
    await trainingService.deleteExternalTraining(req.params.id)
    res.json({ success: true, message: 'External training deleted' })
  } catch (e) { next(e) }
})

module.exports = router