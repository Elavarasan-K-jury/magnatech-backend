const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateTrainingAssignmentInput, UpdateTrainingAssignmentInput, UpdateTrainingRecordInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')
const { scopeOwnAssignments, assertOwnAssignment } = require('../middleware/assignmentScope')

const router = Router()
router.use(authenticate)

// Self-service (employees) — ownership enforced in the service; registered
// before the generic /:id routes so they are never shadowed.
router.put('/:id/start', invalidateCache('training:assignments'), trainingController.selfStartAssignment)
router.put('/records/:id/self', validateZod(UpdateTrainingRecordInput), invalidateCache('training:assignments'), trainingController.selfUpdateRecord)

router.get('/', requirePermission('TRAINING_ASSIGNMENT_VIEW'), scopeOwnAssignments, cacheMiddleware('training:assignments', 60), trainingController.findAllAssignments)
router.post('/', requirePermission('TRAINING_ASSIGNMENT_CREATE'), validateZod(CreateTrainingAssignmentInput), invalidateCache('training:assignments'), trainingController.createAssignment)
router.get('/:id', requirePermission('TRAINING_ASSIGNMENT_VIEW'), assertOwnAssignment, cacheMiddleware('training:assignments', 120), trainingController.findAssignmentById)
router.put('/:id', requirePermission('TRAINING_ASSIGNMENT_EDIT'), validateZod(UpdateTrainingAssignmentInput), invalidateCache('training:assignments'), trainingController.updateAssignment)
router.delete('/:id', requirePermission('TRAINING_ASSIGNMENT_DELETE'), invalidateCache('training:assignments'), trainingController.deleteAssignment)
router.get('/:assignmentId/records', requirePermission('TRAINING_ASSIGNMENT_VIEW'), assertOwnAssignment, trainingController.findRecordsByAssignment)
router.put('/records/:id', requirePermission('TRAINING_ASSIGNMENT_EDIT'), validateZod(UpdateTrainingRecordInput), invalidateCache('training:assignments'), trainingController.updateRecord)

module.exports = router
