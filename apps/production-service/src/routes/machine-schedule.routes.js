const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMachineScheduleInput, UpdateMachineScheduleInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_MACHINE_SCHEDULE_VIEW'), productionController.findAllMachineSchedules)
router.post('/', requirePermission('PRODUCTION_MACHINE_SCHEDULE_CREATE'), validateZod(CreateMachineScheduleInput), productionController.createMachineSchedule)
router.get('/:id', requirePermission('PRODUCTION_MACHINE_SCHEDULE_VIEW'), productionController.findMachineScheduleById)
router.put('/:id', requirePermission('PRODUCTION_MACHINE_SCHEDULE_EDIT'), validateZod(UpdateMachineScheduleInput), productionController.updateMachineSchedule)
router.delete('/:id', requirePermission('PRODUCTION_MACHINE_SCHEDULE_DELETE'), productionController.deleteMachineSchedule)

module.exports = router
