const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCustomerOrderInput, UpdateCustomerOrderInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_CUSTOMER_ORDER_VIEW'), salesController.findAllCustomerOrders)
router.post('/', requirePermission('SALES_CUSTOMER_ORDER_CREATE'), validateZod(CreateCustomerOrderInput), salesController.createCustomerOrder)
router.get('/:id', requirePermission('SALES_CUSTOMER_ORDER_VIEW'), salesController.findCustomerOrderById)
router.put('/:id', requirePermission('SALES_CUSTOMER_ORDER_EDIT'), validateZod(UpdateCustomerOrderInput), salesController.updateCustomerOrder)
router.delete('/:id', requirePermission('SALES_CUSTOMER_ORDER_DELETE'), salesController.deleteCustomerOrder)

module.exports = router
