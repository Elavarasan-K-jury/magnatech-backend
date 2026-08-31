const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaintenanceDetailInput, UpdateMaintenanceDetailInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_VIEW'), cacheMiddleware('maintenance:details', 60), maintenanceController.findAllMaintenanceDetails)
router.post('/', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_CREATE'), validateZod(CreateMaintenanceDetailInput), invalidateCache('maintenance:details'), maintenanceController.createMaintenanceDetail)
router.get('/:id', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_VIEW'), cacheMiddleware('maintenance:details', 120), maintenanceController.findMaintenanceDetailById)
router.put('/:id', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_EDIT'), validateZod(UpdateMaintenanceDetailInput), invalidateCache('maintenance:details'), maintenanceController.updateMaintenanceDetail)
router.delete('/:id', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_DELETE'), invalidateCache('maintenance:details'), maintenanceController.deleteMaintenanceDetail)

module.exports = router
