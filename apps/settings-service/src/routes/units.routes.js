const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateUnitInput, UpdateUnitInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', cacheMiddleware('settings:units', 300), settingsController.findAllUnits)
router.post('/', requirePermission('SETTINGS_UNIT_MANAGE'), validateZod(CreateUnitInput), invalidateCache('settings:units'), settingsController.createUnit)
router.get('/:id', cacheMiddleware('settings:units', 300), settingsController.findUnitById)
router.put('/:id', requirePermission('SETTINGS_UNIT_MANAGE'), validateZod(UpdateUnitInput), invalidateCache('settings:units'), settingsController.updateUnit)
router.delete('/:id', requirePermission('SETTINGS_UNIT_MANAGE'), invalidateCache('settings:units'), settingsController.deleteUnit)

module.exports = router
