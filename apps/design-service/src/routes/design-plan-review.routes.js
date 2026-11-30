const { Router } = require('express')
const { designController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDesignPlanReviewInput, UpdateDesignPlanReviewInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DESIGN_PLAN_REVIEW_VIEW'), designController.findAllPlanReviews)
router.post('/', requirePermission('DESIGN_PLAN_REVIEW_CREATE'), validateZod(CreateDesignPlanReviewInput), designController.createPlanReview)
router.get('/:id', requirePermission('DESIGN_PLAN_REVIEW_VIEW'), designController.findPlanReviewById)
router.put('/:id', requirePermission('DESIGN_PLAN_REVIEW_EDIT'), validateZod(UpdateDesignPlanReviewInput), designController.updatePlanReview)
router.delete('/:id', requirePermission('DESIGN_PLAN_REVIEW_DELETE'), designController.deletePlanReview)

module.exports = router
