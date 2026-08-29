const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { UpdateNameConfigurationInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', settingsController.findAllNameConfigurations)
router.put('/', requirePermission('SETTINGS_NAME_CONFIG_MANAGE'), validateZod(UpdateNameConfigurationInput), settingsController.updateNameConfigurations)
router.post('/reset', requirePermission('SETTINGS_NAME_CONFIG_MANAGE'), settingsController.resetNameConfigurations)

module.exports = router
