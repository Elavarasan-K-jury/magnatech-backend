const { Router } = require('express')
const { outsourcingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateOutsourcingOrderInput, UpdateOutsourcingOrderInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('OUTSOURCING_ORDERS_VIEW'), cacheMiddleware('material:outsourcing-orders', 60), outsourcingController.findAllOrders)
router.post('/', requirePermission('OUTSOURCING_ORDERS_CREATE'), validateZod(CreateOutsourcingOrderInput), invalidateCache('material:outsourcing-orders'), outsourcingController.createOrder)
router.get('/rm-picklist', requirePermission('OUTSOURCING_RM_PICKLIST_VIEW'), cacheMiddleware('material:outsourcing-orders', 60), outsourcingController.getRmPicklist)
router.get('/last-purchase', requirePermission('OUTSOURCING_ORDERS_VIEW'), outsourcingController.getLastPurchases)
router.get('/:id', requirePermission('OUTSOURCING_ORDERS_VIEW'), cacheMiddleware('material:outsourcing-orders', 120), outsourcingController.findOrderById)
router.put('/:id', requirePermission('OUTSOURCING_ORDERS_EDIT'), validateZod(UpdateOutsourcingOrderInput), invalidateCache('material:outsourcing-orders'), outsourcingController.updateOrder)
router.patch('/:id/approve', requirePermission('OUTSOURCING_ORDERS_EDIT'), invalidateCache('material:outsourcing-orders'), outsourcingController.acceptOrder)
router.delete('/:id', requirePermission('OUTSOURCING_ORDERS_DELETE'), invalidateCache('material:outsourcing-orders'), outsourcingController.deleteOrder)

module.exports = router
