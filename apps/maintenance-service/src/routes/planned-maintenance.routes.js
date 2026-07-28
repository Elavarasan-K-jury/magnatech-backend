const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePlannedMaintenanceInput, UpdatePlannedMaintenanceInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_VIEW'), maintenanceController.findAllPlannedMaintenances)
router.post('/', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_CREATE'), validateZod(CreatePlannedMaintenanceInput), maintenanceController.createPlannedMaintenance)
router.get('/:id', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_VIEW'), maintenanceController.findPlannedMaintenanceById)
router.put('/:id', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_EDIT'), validateZod(UpdatePlannedMaintenanceInput), maintenanceController.updatePlannedMaintenance)
router.delete('/:id', requirePermission('MAINTENANCE_PLANNED_MAINTENANCE_DELETE'), maintenanceController.deletePlannedMaintenance)

module.exports = router
