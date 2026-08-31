const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDeliveryChallanInput, UpdateDeliveryChallanInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DELIVERY_CHALLANS_VIEW'), cacheMiddleware('material:delivery-challans', 60), materialController.findAllDeliveryChallans)
router.post('/', requirePermission('DELIVERY_CHALLANS_CREATE'), validateZod(CreateDeliveryChallanInput), invalidateCache('material:delivery-challans'), materialController.createDeliveryChallan)
router.get('/:id', requirePermission('DELIVERY_CHALLANS_VIEW'), cacheMiddleware('material:delivery-challans', 120), materialController.findDeliveryChallanById)
router.put('/:id', requirePermission('DELIVERY_CHALLANS_EDIT'), validateZod(UpdateDeliveryChallanInput), invalidateCache('material:delivery-challans'), materialController.updateDeliveryChallan)
router.patch('/:id/close', requirePermission('DELIVERY_CHALLANS_EDIT'), invalidateCache('material:delivery-challans'), materialController.closeDeliveryChallan)
router.patch('/:id/match-po', requirePermission('DELIVERY_CHALLANS_EDIT'), invalidateCache('material:delivery-challans'), materialController.matchDeliveryChallanToPO)
router.delete('/:id', requirePermission('DELIVERY_CHALLANS_DELETE'), invalidateCache('material:delivery-challans'), materialController.deleteDeliveryChallan)

module.exports = router
