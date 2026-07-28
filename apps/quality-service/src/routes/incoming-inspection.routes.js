const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateIncomingInspectionInput, UpdateIncomingInspectionInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_INCOMING_INSPECTION_VIEW'), qualityController.findAllIncomingInspections)
router.post('/', requirePermission('QUALITY_INCOMING_INSPECTION_CREATE'), validateZod(CreateIncomingInspectionInput), qualityController.createIncomingInspection)
router.get('/:id', requirePermission('QUALITY_INCOMING_INSPECTION_VIEW'), qualityController.findIncomingInspectionById)
router.put('/:id', requirePermission('QUALITY_INCOMING_INSPECTION_EDIT'), validateZod(UpdateIncomingInspectionInput), qualityController.updateIncomingInspection)
router.delete('/:id', requirePermission('QUALITY_INCOMING_INSPECTION_DELETE'), qualityController.deleteIncomingInspection)

module.exports = router
