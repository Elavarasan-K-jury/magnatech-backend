const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUARANTINE_REVIEW_VIEW'), materialController.findAllQuarantineReviews)
router.get('/:id', requirePermission('QUARANTINE_REVIEW_VIEW'), materialController.findQuarantineReviewById)
router.patch('/:id/release', requirePermission('QUARANTINE_REVIEW_EDIT'), materialController.releaseQuarantine)
router.patch('/:id/reject', requirePermission('QUARANTINE_REVIEW_EDIT'), materialController.rejectQuarantine)

module.exports = router
