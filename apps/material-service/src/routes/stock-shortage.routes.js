const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), materialController.listStockShortages)
router.get('/grouped', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), materialController.listStockShortageGroups)

module.exports = router
