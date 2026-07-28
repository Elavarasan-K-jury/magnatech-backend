const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePurchaseOrderInput, UpdatePurchaseOrderInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PURCHASE_ORDERS_VIEW'), materialController.findAllPurchaseOrders)
router.post('/', requirePermission('PURCHASE_ORDERS_CREATE'), validateZod(CreatePurchaseOrderInput), materialController.createPurchaseOrder)
router.get('/:id', requirePermission('PURCHASE_ORDERS_VIEW'), materialController.findPurchaseOrderById)
router.put('/:id', requirePermission('PURCHASE_ORDERS_EDIT'), validateZod(UpdatePurchaseOrderInput), materialController.updatePurchaseOrder)
router.patch('/:id/approve', requirePermission('PURCHASE_ORDERS_EDIT'), materialController.approvePurchaseOrder)
router.patch('/:id/amend', requirePermission('PURCHASE_ORDERS_EDIT'), materialController.amendPurchaseOrder)
router.patch('/:id/track', requirePermission('PURCHASE_ORDERS_VIEW'), materialController.trackPurchaseOrder)
router.delete('/:id', requirePermission('PURCHASE_ORDERS_DELETE'), materialController.deletePurchaseOrder)

module.exports = router
