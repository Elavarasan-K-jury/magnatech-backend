const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/batches', requirePermission('QUALITY_TRACEABILITY_VIEW'), qualityController.searchTraceabilityBatches)
router.get('/', requirePermission('QUALITY_TRACEABILITY_VIEW'), qualityController.getBatchTraceability)

module.exports = router
