const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateProcessDetailInput, UpdateProcessDetailInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PROCESS_DETAIL_VIEW'), engineeringController.findAllProcessDetails)
router.post('/', requirePermission('ENGINEERING_PROCESS_DETAIL_CREATE'), validateZod(CreateProcessDetailInput), engineeringController.createProcessDetail)
router.get('/:id', requirePermission('ENGINEERING_PROCESS_DETAIL_VIEW'), engineeringController.findProcessDetailById)
router.put('/:id', requirePermission('ENGINEERING_PROCESS_DETAIL_EDIT'), validateZod(UpdateProcessDetailInput), engineeringController.updateProcessDetail)
router.delete('/:id', requirePermission('ENGINEERING_PROCESS_DETAIL_DELETE'), engineeringController.deleteProcessDetail)

module.exports = router
