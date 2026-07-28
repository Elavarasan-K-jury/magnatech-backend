const { Router } = require('express')
const healthRoutes = require('./health.routes')
const machineRoutes = require('./machine.routes')
const plannedMaintenanceRoutes = require('./planned-maintenance.routes')
const maintenanceDetailRoutes = require('./maintenance-detail.routes')
const spareRoutes = require('./spare.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/machines', machineRoutes)
router.use('/planned-maintenances', plannedMaintenanceRoutes)
router.use('/maintenance-details', maintenanceDetailRoutes)
router.use('/spares', spareRoutes)

module.exports = router
