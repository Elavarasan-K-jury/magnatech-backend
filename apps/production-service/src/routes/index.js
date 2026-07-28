const { Router } = require('express')
const healthRoutes = require('./health.routes')
const routeCardRoutes = require('./route-card.routes')
const machineScheduleRoutes = require('./machine-schedule.routes')
const logEntryRoutes = require('./log-entry.routes')
const fixtureDetailRoutes = require('./fixture-detail.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/route-cards', routeCardRoutes)
router.use('/machine-schedules', machineScheduleRoutes)
router.use('/log-entries', logEntryRoutes)
router.use('/fixture-details', fixtureDetailRoutes)

module.exports = router
