const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput, UpdateActionStatusInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_ECN_VIEW'), cacheMiddleware('engineering:ecns', 60), engineeringController.findAllEngineeringChangeNotes)
router.post('/', requirePermission('ENGINEERING_ECN_CREATE'), validateZod(CreateEngineeringChangeNoteInput), invalidateCache('engineering:ecns'), engineeringController.createEngineeringChangeNote)
router.get('/:id', requirePermission('ENGINEERING_ECN_VIEW'), cacheMiddleware('engineering:ecns', 120), engineeringController.findEngineeringChangeNoteById)
router.put('/:id', requirePermission('ENGINEERING_ECN_EDIT'), validateZod(UpdateEngineeringChangeNoteInput), invalidateCache('engineering:ecns'), engineeringController.updateEngineeringChangeNote)
router.post('/:id/approve', requirePermission('ECN_APPROVE'), invalidateCache('engineering:ecns'), engineeringController.approveEngineeringChangeNote)
router.put('/:id/actions/:actionId/status', validateZod(UpdateActionStatusInput), invalidateCache('engineering:ecns'), engineeringController.updateEngineeringChangeActionStatus)
router.delete('/:id', requirePermission('ENGINEERING_ECN_DELETE'), invalidateCache('engineering:ecns'), engineeringController.deleteEngineeringChangeNote)

module.exports = router
