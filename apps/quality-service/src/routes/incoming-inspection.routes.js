const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateIncomingInspectionInput, UpdateIncomingInspectionInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_INCOMING_INSPECTION_VIEW'), cacheMiddleware('quality:incoming-inspections', 60), qualityController.findAllIncomingInspections)
router.post('/', requirePermission('QUALITY_INCOMING_INSPECTION_CREATE'), validateZod(CreateIncomingInspectionInput), invalidateCache('quality:incoming-inspections'), qualityController.createIncomingInspection)
router.get('/options', qualityController.getIncomingInspectionOptions)
router.get('/:id', requirePermission('QUALITY_INCOMING_INSPECTION_VIEW'), cacheMiddleware('quality:incoming-inspections', 120), qualityController.findIncomingInspectionById)
router.put('/:id', requirePermission('QUALITY_INCOMING_INSPECTION_EDIT'), validateZod(UpdateIncomingInspectionInput), invalidateCache('quality:incoming-inspections'), qualityController.updateIncomingInspection)
router.delete('/:id', requirePermission('QUALITY_INCOMING_INSPECTION_DELETE'), invalidateCache('quality:incoming-inspections'), qualityController.deleteIncomingInspection)

module.exports = router
