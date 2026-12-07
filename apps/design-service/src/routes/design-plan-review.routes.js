const { Router } = require('express')
const { designController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDesignPlanReviewInput, UpdateDesignPlanReviewInput, DesignPlanReviewWorkflowInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DESIGN_PLAN_REVIEW_VIEW'), designController.findAllPlanReviews)
router.post('/', requirePermission('DESIGN_PLAN_REVIEW_CREATE'), validateZod(CreateDesignPlanReviewInput), designController.createPlanReview)
router.get('/:id', requirePermission('DESIGN_PLAN_REVIEW_VIEW'), designController.findPlanReviewById)
router.put('/:id', requirePermission('DESIGN_PLAN_REVIEW_EDIT'), validateZod(UpdateDesignPlanReviewInput), designController.updatePlanReview)
router.post('/:id/submit', requirePermission('DESIGN_PLAN_REVIEW_EDIT'), designController.submitPlanReview)
router.post('/:id/review', requirePermission('DESIGN_PLAN_REVIEW_REVIEW'), validateZod(DesignPlanReviewWorkflowInput), designController.reviewPlanReview)
router.post('/:id/approve', requirePermission('DESIGN_PLAN_REVIEW_APPROVE'), validateZod(DesignPlanReviewWorkflowInput), designController.approvePlanReview)
router.post('/:id/reopen', requirePermission('DESIGN_PLAN_REVIEW_EDIT'), validateZod(DesignPlanReviewWorkflowInput), designController.reopenPlanReview)
router.delete('/:id', requirePermission('DESIGN_PLAN_REVIEW_DELETE'), designController.deletePlanReview)

module.exports = router
