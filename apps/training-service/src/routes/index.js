const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const healthRoutes = require('./health.routes')
const categoryRoutes = require('./category.routes')
const itemRoutes = require('./item.routes')
const planRoutes = require('./plan.routes')
const assignmentRoutes = require('./assignment.routes')
const { trainingController } = require('../controllers')

const router = Router()
router.use('/health', healthRoutes)
router.use('/categories', categoryRoutes)
router.use('/items', itemRoutes)
router.use('/plans', planRoutes)
router.use('/assignments', assignmentRoutes)
router.get('/stats', authenticate, requirePermission('ALL_ACCESS'), trainingController.getStats)

module.exports = router
