const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateStockRegisterInput, UpdateStockRegisterInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), cacheMiddleware('material:stock-register', 60), materialController.findAllStockRegister)
router.post('/', requirePermission('MATERIAL_STOCK_REGISTER_CREATE'), validateZod(CreateStockRegisterInput), invalidateCache('material:stock-register'), materialController.createStockRegister)
router.get('/options', materialController.getStockRegisterOptions)
router.get('/:id', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), cacheMiddleware('material:stock-register', 120), materialController.findStockRegisterById)
router.put('/:id', requirePermission('MATERIAL_STOCK_REGISTER_EDIT'), validateZod(UpdateStockRegisterInput), invalidateCache('material:stock-register'), materialController.updateStockRegister)
router.delete('/:id', requirePermission('MATERIAL_STOCK_REGISTER_DELETE'), invalidateCache('material:stock-register'), materialController.deleteStockRegister)

module.exports = router
