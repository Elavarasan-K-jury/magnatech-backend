const { Router } = require('express')
const healthRoutes = require('./health.routes')
const productRoutes = require('./product.routes')
const partRoutes = require('./part.routes')
const bomRoutes = require('./bom.routes')
const ecnRoutes = require('./ecn.routes')
const processDetailRoutes = require('./process-detail.routes')
const processMachineMappingRoutes = require('./process-machine-mapping.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/products', productRoutes)
router.use('/parts', partRoutes)
router.use('/boms', bomRoutes)
router.use('/ecns', ecnRoutes)
router.use('/process-details', processDetailRoutes)
router.use('/process-machine-mappings', processMachineMappingRoutes)

module.exports = router
