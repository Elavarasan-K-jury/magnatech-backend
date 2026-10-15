const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateQualityPlanInput, UpdateQualityPlanInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_PLAN_VIEW'), cacheMiddleware('quality:quality-plans', 60), qualityController.findAllQualityPlans)
router.get('/next-id', requirePermission('QUALITY_PLAN_VIEW'), qualityController.getNextPlanId)
router.post('/', requirePermission('QUALITY_PLAN_CREATE'), validateZod(CreateQualityPlanInput), invalidateCache('quality:quality-plans'), qualityController.createQualityPlan)
router.get('/options', qualityController.getQualityPlanOptions)
router.get('/:id', requirePermission('QUALITY_PLAN_VIEW'), cacheMiddleware('quality:quality-plans', 120), qualityController.findQualityPlanById)
router.put('/:id', requirePermission('QUALITY_PLAN_EDIT'), validateZod(UpdateQualityPlanInput), invalidateCache('quality:quality-plans'), qualityController.updateQualityPlan)
router.delete('/:id', requirePermission('QUALITY_PLAN_DELETE'), invalidateCache('quality:quality-plans'), qualityController.deleteQualityPlan)

module.exports = router
