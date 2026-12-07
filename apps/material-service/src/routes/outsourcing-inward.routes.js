const { Router } = require('express')
const { outsourcingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateOutsourcingInwardInput, UpdateOutsourcingInwardInput, InspectOutsourcingInwardInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

const inwardReadPermissions = ['OUTSOURCING_INWARD_VIEW', 'QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_EDIT']

router.get('/', requirePermission(inwardReadPermissions), cacheMiddleware('material:outsourcing-inwards', 60), outsourcingController.findAllInwards)
router.post('/', requirePermission('OUTSOURCING_INWARD_CREATE'), validateZod(CreateOutsourcingInwardInput), invalidateCache('material:outsourcing-inwards'), invalidateCache('material:outsourcing-orders'), outsourcingController.createInward)
router.get('/:id', requirePermission(inwardReadPermissions), cacheMiddleware('material:outsourcing-inwards', 120), outsourcingController.findInwardById)
router.put('/:id', requirePermission('OUTSOURCING_INWARD_EDIT'), validateZod(UpdateOutsourcingInwardInput), invalidateCache('material:outsourcing-inwards'), invalidateCache('material:outsourcing-orders'), outsourcingController.updateInward)
router.delete('/:id', requirePermission('OUTSOURCING_INWARD_DELETE'), invalidateCache('material:outsourcing-inwards'), invalidateCache('material:outsourcing-orders'), outsourcingController.deleteInward)
router.patch('/:id/inspection', requirePermission('QUALITY_INCOMING_INSPECTION_EDIT'), validateZod(InspectOutsourcingInwardInput), invalidateCache('material:outsourcing-inwards'), invalidateCache('material:outsourcing-orders'), invalidateCache('material:stock-register'), outsourcingController.inspectInward)

module.exports = router
