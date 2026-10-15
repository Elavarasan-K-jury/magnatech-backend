const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFinalInspectionInput, UpdateFinalInspectionInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_FINAL_INSPECTION_VIEW'), cacheMiddleware('quality:final-inspections', 60), qualityController.findAllFinalInspections)
router.post('/', requirePermission('QUALITY_FINAL_INSPECTION_CREATE'), validateZod(CreateFinalInspectionInput), invalidateCache('quality:final-inspections'), qualityController.createFinalInspection)
router.get('/options', qualityController.getFinalInspectionOptions)
router.get('/:id', requirePermission('QUALITY_FINAL_INSPECTION_VIEW'), cacheMiddleware('quality:final-inspections', 120), qualityController.findFinalInspectionById)
router.put('/:id', requirePermission('QUALITY_FINAL_INSPECTION_EDIT'), validateZod(UpdateFinalInspectionInput), invalidateCache('quality:final-inspections'), qualityController.updateFinalInspection)
router.delete('/:id', requirePermission('QUALITY_FINAL_INSPECTION_DELETE'), invalidateCache('quality:final-inspections'), qualityController.deleteFinalInspection)

module.exports = router
