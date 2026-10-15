const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { SaveCustomerOrderInput, UpdateSaveCustomerOrderInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_CUSTOMER_ORDER_VIEW'), cacheMiddleware('sales:customer-orders', 60), salesController.findAllCustomerOrders)
router.post('/', requirePermission('SALES_CUSTOMER_ORDER_CREATE'), validateZod(SaveCustomerOrderInput), invalidateCache('sales:customer-orders'), salesController.createCustomerOrder)
router.get('/options', salesController.getCustomerOrderOptions)
router.get('/:id', requirePermission('SALES_CUSTOMER_ORDER_VIEW'), cacheMiddleware('sales:customer-orders', 120), salesController.findCustomerOrderById)
router.put('/:id', requirePermission('SALES_CUSTOMER_ORDER_EDIT'), validateZod(UpdateSaveCustomerOrderInput), invalidateCache('sales:customer-orders'), salesController.updateCustomerOrder)
router.delete('/:id', requirePermission('SALES_CUSTOMER_ORDER_DELETE'), invalidateCache('sales:customer-orders'), salesController.deleteCustomerOrder)

module.exports = router
