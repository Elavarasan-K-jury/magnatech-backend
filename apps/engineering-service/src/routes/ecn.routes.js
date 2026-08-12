const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput, UpdateActionStatusInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_ECN_VIEW'), engineeringController.findAllEngineeringChangeNotes)
router.post('/', requirePermission('ENGINEERING_ECN_CREATE'), validateZod(CreateEngineeringChangeNoteInput), engineeringController.createEngineeringChangeNote)
router.get('/:id', requirePermission('ENGINEERING_ECN_VIEW'), engineeringController.findEngineeringChangeNoteById)
router.put('/:id', requirePermission('ENGINEERING_ECN_EDIT'), validateZod(UpdateEngineeringChangeNoteInput), engineeringController.updateEngineeringChangeNote)
router.post('/:id/approve', requirePermission('ECN_APPROVE'), engineeringController.approveEngineeringChangeNote)
router.put('/:id/actions/:actionId/status', validateZod(UpdateActionStatusInput), engineeringController.updateEngineeringChangeActionStatus)
router.delete('/:id', requirePermission('ENGINEERING_ECN_DELETE'), engineeringController.deleteEngineeringChangeNote)

module.exports = router
