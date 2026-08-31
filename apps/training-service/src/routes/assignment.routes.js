const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateTrainingAssignmentInput, UpdateTrainingAssignmentInput, UpdateTrainingRecordInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('TRAINING_ASSIGNMENT_VIEW'), cacheMiddleware('training:assignments', 60), trainingController.findAllAssignments)
router.post('/', requirePermission('TRAINING_ASSIGNMENT_CREATE'), validateZod(CreateTrainingAssignmentInput), invalidateCache('training:assignments'), trainingController.createAssignment)
router.get('/:id', requirePermission('TRAINING_ASSIGNMENT_VIEW'), cacheMiddleware('training:assignments', 120), trainingController.findAssignmentById)
router.put('/:id', requirePermission('TRAINING_ASSIGNMENT_EDIT'), validateZod(UpdateTrainingAssignmentInput), invalidateCache('training:assignments'), trainingController.updateAssignment)
router.delete('/:id', requirePermission('TRAINING_ASSIGNMENT_DELETE'), invalidateCache('training:assignments'), trainingController.deleteAssignment)
router.get('/:assignmentId/records', requirePermission('TRAINING_ASSIGNMENT_VIEW'), trainingController.findRecordsByAssignment)
router.put('/records/:id', requirePermission('TRAINING_ASSIGNMENT_EDIT'), validateZod(UpdateTrainingRecordInput), trainingController.updateRecord)

module.exports = router
