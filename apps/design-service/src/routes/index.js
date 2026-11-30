const { Router } = require('express')
const healthRoutes = require('./health.routes')
const designInputReportRoutes = require('./design-input-report.routes')
const designPlanReviewRoutes = require('./design-plan-review.routes')
const designOutputDocumentRoutes = require('./design-output-document.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/design-input-reports', designInputReportRoutes)
router.use('/design-plan-reviews', designPlanReviewRoutes)
router.use('/design-output-documents', designOutputDocumentRoutes)

module.exports = router
