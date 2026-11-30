const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('VENDOR_STOCK_VIEW'), materialController.findVendorStock)
router.get('/vendors', requirePermission('VENDOR_STOCK_VIEW'), materialController.findVendorStockVendors)

module.exports = router
