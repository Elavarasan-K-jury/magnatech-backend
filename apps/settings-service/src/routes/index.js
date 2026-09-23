const { Router } = require('express')
const healthRoutes = require('./health.routes')
const supplierScopesRoutes = require('./supplier-scopes.routes')
const customerSegmentsRoutes = require('./customer-segments.routes')
const nameConfigurationsRoutes = require('./name-configurations.routes')
const machineTypesRoutes = require('./machine-types.routes')
const companyRoutes = require('./company.routes')
const skillMatrixFieldsRoutes = require('./skill-matrix-fields.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/supplier-scopes', supplierScopesRoutes)
router.use('/customer-segments', customerSegmentsRoutes)
router.use('/name-configurations', nameConfigurationsRoutes)
router.use('/machine-types', machineTypesRoutes)
router.use('/company', companyRoutes)
router.use('/skill-matrix-fields', skillMatrixFieldsRoutes)

module.exports = router