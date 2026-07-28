const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMachineInput, UpdateMachineInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_MACHINE_VIEW'), maintenanceController.findAllMachines)
router.post('/', requirePermission('MAINTENANCE_MACHINE_CREATE'), validateZod(CreateMachineInput), maintenanceController.createMachine)
router.get('/:id', requirePermission('MAINTENANCE_MACHINE_VIEW'), maintenanceController.findMachineById)
router.put('/:id', requirePermission('MAINTENANCE_MACHINE_EDIT'), validateZod(UpdateMachineInput), maintenanceController.updateMachine)
router.delete('/:id', requirePermission('MAINTENANCE_MACHINE_DELETE'), maintenanceController.deleteMachine)

module.exports = router
