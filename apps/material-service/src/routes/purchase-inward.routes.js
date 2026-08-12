const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePurchaseInwardInput, UpdatePurchaseInwardInput, InspectPurchaseInwardInput, ReturnPurchaseInwardInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PURCHASE_INWARD_VIEW'), materialController.findAllPurchaseInwards)
router.post('/', requirePermission('PURCHASE_INWARD_CREATE'), validateZod(CreatePurchaseInwardInput), materialController.createPurchaseInward)
router.get('/:id', requirePermission('PURCHASE_INWARD_VIEW'), materialController.findPurchaseInwardById)
router.put('/:id', requirePermission('PURCHASE_INWARD_EDIT'), validateZod(UpdatePurchaseInwardInput), materialController.updatePurchaseInward)
router.delete('/:id', requirePermission('PURCHASE_INWARD_DELETE'), materialController.deletePurchaseInward)
router.patch('/:id/inspection', requirePermission('QUALITY_INCOMING_INSPECTION_EDIT'), validateZod(InspectPurchaseInwardInput), materialController.inspectPurchaseInward)
router.post('/:id/return', requirePermission('REJECTION_RETURNS_CREATE'), validateZod(ReturnPurchaseInwardInput), materialController.returnPurchaseInward)

module.exports = router