const { Router } = require('express')
const healthRoutes = require('./health.routes')
const fileRoutes = require('./file.routes')

const router = Router()

router.use('/health', healthRoutes)
router.use('/files', fileRoutes)

module.exports = router
