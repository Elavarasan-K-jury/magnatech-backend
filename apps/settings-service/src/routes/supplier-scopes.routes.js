const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSupplierScopeInput, UpdateSupplierScopeInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', cacheMiddleware('settings:supplier-scopes', 300), settingsController.findAllSupplierScopes)
router.post('/', requirePermission('SETTINGS_SUPPLIER_SCOPE_MANAGE'), validateZod(CreateSupplierScopeInput), invalidateCache('settings:supplier-scopes'), settingsController.createSupplierScope)
router.get('/:id', cacheMiddleware('settings:supplier-scopes', 300), settingsController.findSupplierScopeById)
router.put('/:id', requirePermission('SETTINGS_SUPPLIER_SCOPE_MANAGE'), validateZod(UpdateSupplierScopeInput), invalidateCache('settings:supplier-scopes'), settingsController.updateSupplierScope)
router.delete('/:id', requirePermission('SETTINGS_SUPPLIER_SCOPE_MANAGE'), invalidateCache('settings:supplier-scopes'), settingsController.deleteSupplierScope)

module.exports = router