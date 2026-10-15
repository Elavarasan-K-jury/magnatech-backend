const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePurchaseInwardInput, UpdatePurchaseInwardInput, InspectPurchaseInwardInput, ReturnPurchaseInwardInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PURCHASE_INWARD_VIEW'), cacheMiddleware('material:purchase-inwards', 60), materialController.findAllPurchaseInwards)
router.post('/', requirePermission('PURCHASE_INWARD_CREATE'), validateZod(CreatePurchaseInwardInput), invalidateCache('material:purchase-inwards'), invalidateCache('material:purchase-orders'), materialController.createPurchaseInward)
router.get('/options', materialController.getPurchaseInwardOptions)
router.get('/:id', requirePermission('PURCHASE_INWARD_VIEW'), cacheMiddleware('material:purchase-inwards', 120), materialController.findPurchaseInwardById)
router.put('/:id', requirePermission('PURCHASE_INWARD_EDIT'), validateZod(UpdatePurchaseInwardInput), invalidateCache('material:purchase-inwards'), invalidateCache('material:purchase-orders'), materialController.updatePurchaseInward)
router.delete('/:id', requirePermission('PURCHASE_INWARD_DELETE'), invalidateCache('material:purchase-inwards'), invalidateCache('material:purchase-orders'), materialController.deletePurchaseInward)
router.patch('/:id/inspection', requirePermission('QUALITY_INCOMING_INSPECTION_EDIT'), validateZod(InspectPurchaseInwardInput), invalidateCache('material:purchase-inwards'), invalidateCache('material:stock-register'), invalidateCache('material:purchase-orders'), materialController.inspectPurchaseInward)
router.post('/:id/return', requirePermission('REJECTION_RETURNS_CREATE'), validateZod(ReturnPurchaseInwardInput), invalidateCache('material:purchase-inwards'), materialController.returnPurchaseInward)

module.exports = router