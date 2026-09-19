const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_FINAL_VIEW'), qualityController.findAllFGCredits)
router.get('/next-no', requirePermission('QUALITY_FINAL_CREATE'), qualityController.getNextFgCreditNo)
router.post('/', requirePermission('QUALITY_FINAL_CREATE'), qualityController.createFGCredit)
router.post('/credit-from-inspection/:inspectionId', requirePermission('QUALITY_FINAL_CREATE'), qualityController.creditFromFinalInspection)
router.get('/:id', requirePermission('QUALITY_FINAL_VIEW'), qualityController.findFGCreditById)
router.put('/:id', requirePermission('QUALITY_FINAL_CREATE'), qualityController.updateFGCredit)
router.delete('/:id', requirePermission('QUALITY_FINAL_CREATE'), qualityController.deleteFGCredit)

module.exports = router
