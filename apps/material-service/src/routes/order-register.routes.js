const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateOrderRegisterInput, UpdateOrderRegisterInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ORDER_REGISTER_VIEW'), cacheMiddleware('material:order-register', 60), materialController.findAllOrders)
router.post('/', requirePermission('ORDER_REGISTER_CREATE'), validateZod(CreateOrderRegisterInput), invalidateCache('material:order-register'), materialController.createOrder)
router.get('/:id', requirePermission('ORDER_REGISTER_VIEW'), cacheMiddleware('material:order-register', 120), materialController.findOrderById)
router.put('/:id', requirePermission('ORDER_REGISTER_EDIT'), validateZod(UpdateOrderRegisterInput), invalidateCache('material:order-register'), materialController.updateOrder)
router.patch('/:id/cancel', requirePermission('ORDER_REGISTER_EDIT'), invalidateCache('material:order-register'), materialController.cancelOrder)
router.patch('/:id/close', requirePermission('ORDER_REGISTER_EDIT'), invalidateCache('material:order-register'), materialController.closeOrder)
router.delete('/:id', requirePermission('ORDER_REGISTER_DELETE'), invalidateCache('material:order-register'), materialController.deleteOrder)

module.exports = router
