const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateQualityPlanInput, UpdateQualityPlanInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_QUALITY_PLAN_VIEW'), qualityController.findAllQualityPlans)
router.get('/next-id', requirePermission('QUALITY_QUALITY_PLAN_VIEW'), qualityController.getNextPlanId)
router.post('/', requirePermission('QUALITY_QUALITY_PLAN_CREATE'), validateZod(CreateQualityPlanInput), qualityController.createQualityPlan)
router.get('/:id', requirePermission('QUALITY_QUALITY_PLAN_VIEW'), qualityController.findQualityPlanById)
router.put('/:id', requirePermission('QUALITY_QUALITY_PLAN_EDIT'), validateZod(UpdateQualityPlanInput), qualityController.updateQualityPlan)
router.delete('/:id', requirePermission('QUALITY_QUALITY_PLAN_DELETE'), qualityController.deleteQualityPlan)

module.exports = router
