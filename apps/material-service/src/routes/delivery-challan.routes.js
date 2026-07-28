const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDeliveryChallanInput, UpdateDeliveryChallanInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DELIVERY_CHALLANS_VIEW'), materialController.findAllDeliveryChallans)
router.post('/', requirePermission('DELIVERY_CHALLANS_CREATE'), validateZod(CreateDeliveryChallanInput), materialController.createDeliveryChallan)
router.get('/:id', requirePermission('DELIVERY_CHALLANS_VIEW'), materialController.findDeliveryChallanById)
router.put('/:id', requirePermission('DELIVERY_CHALLANS_EDIT'), validateZod(UpdateDeliveryChallanInput), materialController.updateDeliveryChallan)
router.patch('/:id/close', requirePermission('DELIVERY_CHALLANS_EDIT'), materialController.closeDeliveryChallan)
router.patch('/:id/match-po', requirePermission('DELIVERY_CHALLANS_EDIT'), materialController.matchDeliveryChallanToPO)
router.delete('/:id', requirePermission('DELIVERY_CHALLANS_DELETE'), materialController.deleteDeliveryChallan)

module.exports = router
