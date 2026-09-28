const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, validateZod, requirePermission } = require('../middleware')
const { UpdateCompanyInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', cacheMiddleware('settings:company', 300), settingsController.getCompany)
router.put('/', requirePermission('SETTINGS_COMPANY_MANAGE'), validateZod(UpdateCompanyInput), invalidateCache('settings:company'), settingsController.updateCompany)

module.exports = router
