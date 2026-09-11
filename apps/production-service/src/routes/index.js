const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const healthRoutes = require('./health.routes')
const routeCardRoutes = require('./route-card.routes')
const machineScheduleRoutes = require('./machine-schedule.routes')
const logEntryRoutes = require('./log-entry.routes')
const fixtureDetailRoutes = require('./fixture-detail.routes')
const batchRoutes = require('./batch.routes')
const toolRoutes = require('./tool.routes')
const { productionController } = require('../controllers')
const { RouteCard, RouteCardLine, LogEntry, Batch } = require('../models')

const router = Router()
router.use('/health', healthRoutes)
router.use('/route-cards', routeCardRoutes)
router.use('/machine-schedules', machineScheduleRoutes)
router.use('/log-entries', logEntryRoutes)
router.use('/fixture-details', fixtureDetailRoutes)
router.use('/batches', batchRoutes)
router.use('/tools', toolRoutes)
router.get('/stats', authenticate, requirePermission('ALL_ACCESS'), productionController.getStats)

const depMap = {
  routecard: [
    { model: 'RouteCardLine', desc: 'Route Card Lines', check: async (id) => RouteCardLine.count({ where: { routeCardId: id }, paranoid: false }) },
    { model: 'LogEntry', desc: 'Log Entries', check: async (id) => { const rc = await RouteCard.findByPk(id); if (!rc) return 0; return LogEntry.count({ where: { routeCardNo: rc.routeCardNo }, paranoid: false }) } },
  ],
}

router.get('/check-dependencies/:model/:id', authenticate, async (req, res) => {
  try {
    const { model, id } = req.params
    const checks = depMap[model.toLowerCase()]
    if (!checks) return res.json({ success: true, data: { dependencies: [] } })
    const results = await Promise.all(checks.map(async (d) => ({ model: d.model, description: d.desc, count: await d.check(id) })))
    res.json({ success: true, data: { dependencies: results } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router
