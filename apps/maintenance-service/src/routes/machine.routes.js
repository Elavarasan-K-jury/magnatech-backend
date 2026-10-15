const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMachineInput, UpdateMachineInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_MACHINE_VIEW'), cacheMiddleware('maintenance:machines', 60), maintenanceController.findAllMachines)
router.post('/', requirePermission('MAINTENANCE_MACHINE_CREATE'), validateZod(CreateMachineInput), invalidateCache('maintenance:machines'), maintenanceController.createMachine)
router.get('/options', maintenanceController.getMachineOptions)
router.get('/:id', requirePermission('MAINTENANCE_MACHINE_VIEW'), cacheMiddleware('maintenance:machines', 120), maintenanceController.findMachineById)
router.put('/:id', requirePermission('MAINTENANCE_MACHINE_EDIT'), validateZod(UpdateMachineInput), invalidateCache('maintenance:machines'), maintenanceController.updateMachine)
router.delete('/:id', requirePermission('MAINTENANCE_MACHINE_DELETE'), invalidateCache('maintenance:machines'), maintenanceController.deleteMachine)

module.exports = router
