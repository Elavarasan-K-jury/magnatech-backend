const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateStockRegisterInput, UpdateStockRegisterInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), materialController.findAllStockRegister)
router.post('/', requirePermission('MATERIAL_STOCK_REGISTER_CREATE'), validateZod(CreateStockRegisterInput), materialController.createStockRegister)
router.get('/:id', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), materialController.findStockRegisterById)
router.put('/:id', requirePermission('MATERIAL_STOCK_REGISTER_EDIT'), validateZod(UpdateStockRegisterInput), materialController.updateStockRegister)
router.delete('/:id', requirePermission('MATERIAL_STOCK_REGISTER_DELETE'), materialController.deleteStockRegister)

module.exports = router
