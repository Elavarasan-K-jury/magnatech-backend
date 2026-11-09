const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePurchaseOrderInput, UpdatePurchaseOrderInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PURCHASE_ORDERS_VIEW'), cacheMiddleware('material:purchase-orders', 60), materialController.findAllPurchaseOrders)
router.post('/', requirePermission('PURCHASE_ORDERS_CREATE'), validateZod(CreatePurchaseOrderInput), invalidateCache('material:purchase-orders'), materialController.createPurchaseOrder)
router.get('/options', materialController.getPurchaseOrderOptions)
router.get('/last-purchase', requirePermission('PURCHASE_ORDERS_VIEW'), materialController.getLastPurchases)
router.get('/:id', requirePermission('PURCHASE_ORDERS_VIEW'), cacheMiddleware('material:purchase-orders', 120), materialController.findPurchaseOrderById)
router.put('/:id', requirePermission('PURCHASE_ORDERS_EDIT'), validateZod(UpdatePurchaseOrderInput), invalidateCache('material:purchase-orders'), materialController.updatePurchaseOrder)
router.patch('/:id/approve', requirePermission('PURCHASE_ORDERS_EDIT'), invalidateCache('material:purchase-orders'), materialController.approvePurchaseOrder)
router.patch('/:id/amend', requirePermission('PURCHASE_ORDERS_EDIT'), invalidateCache('material:purchase-orders'), materialController.amendPurchaseOrder)
router.patch('/:id/track', requirePermission('PURCHASE_ORDERS_VIEW'), materialController.trackPurchaseOrder)
router.delete('/:id', requirePermission('PURCHASE_ORDERS_DELETE'), invalidateCache('material:purchase-orders'), materialController.deletePurchaseOrder)

module.exports = router
