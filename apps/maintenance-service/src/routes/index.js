const { Router } = require('express')
const healthRoutes = require('./health.routes')
const machineRoutes = require('./machine.routes')
const plannedMaintenanceRoutes = require('./planned-maintenance.routes')
const maintenanceDetailRoutes = require('./maintenance-detail.routes')
const spareRoutes = require('./spare.routes')
const { PlannedMaintenance, MaintenanceDetail, SparesManagement } = require('../models')
const { Op } = require('sequelize')

const router = Router()
router.use('/health', healthRoutes)
router.use('/machines', machineRoutes)
router.use('/planned-maintenances', plannedMaintenanceRoutes)
router.use('/maintenance-details', maintenanceDetailRoutes)
router.use('/spares', spareRoutes)

const depMap = {
  machinedetail: [
    { model: 'PlannedMaintenance', desc: 'Planned Maintenance', check: async (id) => { const m = await require('../models').MachineDetail.findByPk(id); if (!m) return 0; return PlannedMaintenance.count({ where: { [Op.or]: [{ machineId: id }, { machineId: m.machineNo }] }, paranoid: false }) } },
    { model: 'MaintenanceDetail', desc: 'Maintenance Details', check: async (id) => { const m = await require('../models').MachineDetail.findByPk(id); if (!m) return 0; return MaintenanceDetail.count({ where: { [Op.or]: [{ machineId: id }, { machineId: m.machineNo }] }, paranoid: false }) } },
    { model: 'SparesManagement', desc: 'Spares Management', check: async (id) => { const m = await require('../models').MachineDetail.findByPk(id); if (!m) return 0; return SparesManagement.count({ where: { [Op.or]: [{ linkedMachineId: id }, { linkedMachineId: m.machineNo }] }, paranoid: false }) } },
  ],
  plannedmaintenance: [],
  maintenancedetail: [],
  sparesmanagement: [],
}

router.get('/check-dependencies/:model/:id', async (req, res) => {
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
