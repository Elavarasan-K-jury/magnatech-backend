const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateInprocessInspectionInput, UpdateInprocessInspectionInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_INPROCESS_INSPECTION_VIEW'), qualityController.findAllInprocessInspections)
router.post('/', requirePermission('QUALITY_INPROCESS_INSPECTION_CREATE'), validateZod(CreateInprocessInspectionInput), qualityController.createInprocessInspection)
router.get('/:id', requirePermission('QUALITY_INPROCESS_INSPECTION_VIEW'), qualityController.findInprocessInspectionById)
router.put('/:id', requirePermission('QUALITY_INPROCESS_INSPECTION_EDIT'), validateZod(UpdateInprocessInspectionInput), qualityController.updateInprocessInspection)
router.delete('/:id', requirePermission('QUALITY_INPROCESS_INSPECTION_DELETE'), qualityController.deleteInprocessInspection)

module.exports = router
