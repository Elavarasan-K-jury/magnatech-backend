const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFinalInspectionInput, UpdateFinalInspectionInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_FINAL_INSPECTION_VIEW'), qualityController.findAllFinalInspections)
router.post('/', requirePermission('QUALITY_FINAL_INSPECTION_CREATE'), validateZod(CreateFinalInspectionInput), qualityController.createFinalInspection)
router.get('/:id', requirePermission('QUALITY_FINAL_INSPECTION_VIEW'), qualityController.findFinalInspectionById)
router.put('/:id', requirePermission('QUALITY_FINAL_INSPECTION_EDIT'), validateZod(UpdateFinalInspectionInput), qualityController.updateFinalInspection)
router.delete('/:id', requirePermission('QUALITY_FINAL_INSPECTION_DELETE'), qualityController.deleteFinalInspection)

module.exports = router
