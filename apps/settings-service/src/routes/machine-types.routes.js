const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMachineTypeInput, UpdateMachineTypeInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', cacheMiddleware('settings:machine-types', 300), settingsController.findAllMachineTypes)
router.post('/', requirePermission('SETTINGS_MACHINE_TYPE_MANAGE'), validateZod(CreateMachineTypeInput), invalidateCache('settings:machine-types'), settingsController.createMachineType)
router.get('/:id', cacheMiddleware('settings:machine-types', 300), settingsController.findMachineTypeById)
router.put('/:id', requirePermission('SETTINGS_MACHINE_TYPE_MANAGE'), validateZod(UpdateMachineTypeInput), invalidateCache('settings:machine-types'), settingsController.updateMachineType)
router.delete('/:id', requirePermission('SETTINGS_MACHINE_TYPE_MANAGE'), invalidateCache('settings:machine-types'), settingsController.deleteMachineType)

module.exports = router
