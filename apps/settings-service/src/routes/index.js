const { Router } = require('express')
const healthRoutes = require('./health.routes')
const supplierScopesRoutes = require('./supplier-scopes.routes')
const customerSegmentsRoutes = require('./customer-segments.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/supplier-scopes', supplierScopesRoutes)
router.use('/customer-segments', customerSegmentsRoutes)

module.exports = router