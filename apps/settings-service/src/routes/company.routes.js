const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, validateZod, requirePermission } = require('../middleware')
const { UpdateCompanyInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()

// Public — login page, favicon and tab title need company branding before auth.
router.get('/branding', cacheMiddleware('settings:branding', 300), settingsController.getBranding)

router.use(authenticate)

router.get('/', cacheMiddleware('settings:company', 300), settingsController.getCompany)
router.put('/', requirePermission('SETTINGS_COMPANY_MANAGE'), validateZod(UpdateCompanyInput), invalidateCache('settings:company'), invalidateCache('settings:branding'), settingsController.updateCompany)

module.exports = router
