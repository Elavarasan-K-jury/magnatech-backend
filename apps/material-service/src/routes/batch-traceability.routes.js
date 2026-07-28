const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('BATCH_TRACEABILITY_VIEW'), materialController.searchBatchTraceability)
router.get('/:id', requirePermission('BATCH_TRACEABILITY_VIEW'), materialController.findBatchTraceabilityById)

module.exports = router
