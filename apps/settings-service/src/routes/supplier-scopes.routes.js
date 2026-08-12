const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSupplierScopeInput, UpdateSupplierScopeInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', settingsController.findAllSupplierScopes)
router.post('/', requirePermission('SETTINGS_SUPPLIER_SCOPE_MANAGE'), validateZod(CreateSupplierScopeInput), settingsController.createSupplierScope)
router.get('/:id', settingsController.findSupplierScopeById)
router.put('/:id', requirePermission('SETTINGS_SUPPLIER_SCOPE_MANAGE'), validateZod(UpdateSupplierScopeInput), settingsController.updateSupplierScope)
router.delete('/:id', requirePermission('SETTINGS_SUPPLIER_SCOPE_MANAGE'), settingsController.deleteSupplierScope)

module.exports = router