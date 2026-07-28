const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateOrderRegisterInput, UpdateOrderRegisterInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ORDER_REGISTER_VIEW'), materialController.findAllOrders)
router.post('/', requirePermission('ORDER_REGISTER_CREATE'), validateZod(CreateOrderRegisterInput), materialController.createOrder)
router.get('/:id', requirePermission('ORDER_REGISTER_VIEW'), materialController.findOrderById)
router.put('/:id', requirePermission('ORDER_REGISTER_EDIT'), validateZod(UpdateOrderRegisterInput), materialController.updateOrder)
router.patch('/:id/cancel', requirePermission('ORDER_REGISTER_EDIT'), materialController.cancelOrder)
router.patch('/:id/close', requirePermission('ORDER_REGISTER_EDIT'), materialController.closeOrder)
router.delete('/:id', requirePermission('ORDER_REGISTER_DELETE'), materialController.deleteOrder)

module.exports = router
