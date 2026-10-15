const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePlannedMaintenanceInput, UpdatePlannedMaintenanceInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_VIEW'), cacheMiddleware('maintenance:planned', 60), maintenanceController.findAllPlannedMaintenances)
router.post('/', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_CREATE'), validateZod(CreatePlannedMaintenanceInput), invalidateCache('maintenance:planned'), maintenanceController.createPlannedMaintenance)
router.get('/options', maintenanceController.getPlannedMaintenanceOptions)
router.get('/:id', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_VIEW'), cacheMiddleware('maintenance:planned', 120), maintenanceController.findPlannedMaintenanceById)
router.put('/:id', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_EDIT'), validateZod(UpdatePlannedMaintenanceInput), invalidateCache('maintenance:planned'), maintenanceController.updatePlannedMaintenance)
router.delete('/:id', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_DELETE'), invalidateCache('maintenance:planned'), maintenanceController.deletePlannedMaintenance)

module.exports = router
