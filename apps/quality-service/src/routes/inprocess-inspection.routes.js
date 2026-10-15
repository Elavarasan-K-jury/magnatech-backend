const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateInprocessInspectionInput, UpdateInprocessInspectionInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_INPROCESS_INSPECTION_VIEW'), cacheMiddleware('quality:inprocess-inspections', 60), qualityController.findAllInprocessInspections)
router.post('/', requirePermission('QUALITY_INPROCESS_INSPECTION_CREATE'), validateZod(CreateInprocessInspectionInput), invalidateCache('quality:inprocess-inspections'), qualityController.createInprocessInspection)
router.get('/options', qualityController.getInprocessInspectionOptions)
router.get('/:id', requirePermission('QUALITY_INPROCESS_INSPECTION_VIEW'), cacheMiddleware('quality:inprocess-inspections', 120), qualityController.findInprocessInspectionById)
router.put('/:id', requirePermission('QUALITY_INPROCESS_INSPECTION_EDIT'), validateZod(UpdateInprocessInspectionInput), invalidateCache('quality:inprocess-inspections'), qualityController.updateInprocessInspection)
router.delete('/:id', requirePermission('QUALITY_INPROCESS_INSPECTION_DELETE'), invalidateCache('quality:inprocess-inspections'), qualityController.deleteInprocessInspection)

module.exports = router
