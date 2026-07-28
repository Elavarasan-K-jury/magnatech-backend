const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_ECN_VIEW'), engineeringController.findAllEngineeringChangeNotes)
router.post('/', requirePermission('ENGINEERING_ECN_CREATE'), validateZod(CreateEngineeringChangeNoteInput), engineeringController.createEngineeringChangeNote)
router.get('/:id', requirePermission('ENGINEERING_ECN_VIEW'), engineeringController.findEngineeringChangeNoteById)
router.put('/:id', requirePermission('ENGINEERING_ECN_EDIT'), validateZod(UpdateEngineeringChangeNoteInput), engineeringController.updateEngineeringChangeNote)
router.delete('/:id', requirePermission('ENGINEERING_ECN_DELETE'), engineeringController.deleteEngineeringChangeNote)

module.exports = router
