const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { UpdateNameConfigurationInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', cacheMiddleware('settings:name-configs', 300), settingsController.findAllNameConfigurations)
router.put('/', requirePermission('SETTINGS_NAME_CONFIG_MANAGE'), validateZod(UpdateNameConfigurationInput), invalidateCache('settings:name-configs'), settingsController.updateNameConfigurations)
router.post('/reset', requirePermission('SETTINGS_NAME_CONFIG_MANAGE'), invalidateCache('settings:name-configs'), settingsController.resetNameConfigurations)

module.exports = router
