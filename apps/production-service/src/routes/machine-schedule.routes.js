const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMachineScheduleInput, UpdateMachineScheduleInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_MACHINE_SCHEDULE_VIEW'), cacheMiddleware('production:machine-schedules', 60), productionController.findAllMachineSchedules)
router.post('/', requirePermission('PRODUCTION_MACHINE_SCHEDULE_CREATE'), validateZod(CreateMachineScheduleInput), invalidateCache('production:machine-schedules'), productionController.createMachineSchedule)
router.get('/:id', requirePermission('PRODUCTION_MACHINE_SCHEDULE_VIEW'), cacheMiddleware('production:machine-schedules', 120), productionController.findMachineScheduleById)
router.put('/:id', requirePermission('PRODUCTION_MACHINE_SCHEDULE_EDIT'), validateZod(UpdateMachineScheduleInput), invalidateCache('production:machine-schedules'), productionController.updateMachineSchedule)
router.delete('/:id', requirePermission('PRODUCTION_MACHINE_SCHEDULE_DELETE'), invalidateCache('production:machine-schedules'), productionController.deleteMachineSchedule)

module.exports = router
