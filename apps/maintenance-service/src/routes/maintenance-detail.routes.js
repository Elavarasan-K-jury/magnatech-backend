const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaintenanceDetailInput, UpdateMaintenanceDetailInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_VIEW'), maintenanceController.findAllMaintenanceDetails)
router.post('/', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_CREATE'), validateZod(CreateMaintenanceDetailInput), maintenanceController.createMaintenanceDetail)
router.get('/:id', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_VIEW'), maintenanceController.findMaintenanceDetailById)
router.put('/:id', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_EDIT'), validateZod(UpdateMaintenanceDetailInput), maintenanceController.updateMaintenanceDetail)
router.delete('/:id', requirePermission('MAINTENANCE_MAINTENANCE_DETAIL_DELETE'), maintenanceController.deleteMaintenanceDetail)

module.exports = router
