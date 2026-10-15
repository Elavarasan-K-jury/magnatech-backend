const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateTrainingPlanInput, UpdateTrainingPlanInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('TRAINING_PLAN_VIEW'), cacheMiddleware('training:plans', 60), trainingController.findAllPlans)
router.post('/', requirePermission('TRAINING_PLAN_CREATE'), validateZod(CreateTrainingPlanInput), invalidateCache('training:plans'), trainingController.createPlan)
router.get('/options', trainingController.getPlanOptions)
router.get('/:id', requirePermission('TRAINING_PLAN_VIEW'), cacheMiddleware('training:plans', 120), trainingController.findPlanById)
router.put('/:id', requirePermission('TRAINING_PLAN_EDIT'), validateZod(UpdateTrainingPlanInput), invalidateCache('training:plans'), trainingController.updatePlan)
router.delete('/:id', requirePermission('TRAINING_PLAN_DELETE'), invalidateCache('training:plans'), trainingController.deletePlan)

module.exports = router
