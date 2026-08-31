const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')
const { cacheMiddleware } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_ORDER_REGISTER_MANAGE'), cacheMiddleware('material:customers', 60), materialController.findAllCustomers)
router.get('/:id', requirePermission('MATERIAL_ORDER_REGISTER_MANAGE'), cacheMiddleware('material:customers', 120), materialController.findCustomerById)

module.exports = router
