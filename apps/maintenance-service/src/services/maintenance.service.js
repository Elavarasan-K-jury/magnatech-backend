const { Op } = require('sequelize')
const { MachineDetail, PlannedMaintenance, MaintenanceDetail, SparesManagement } = require('../models')
const { NotFoundError, AppError, getPlantCode, emitEvent } = require('@aerospace/shared-utils')

const FREQ_DAYS = { Daily: 1, Weekly: 7, Monthly: 30, Quarterly: 90, 'Half Year': 180, Yearly: 365 }

const todayStr = () => new Date().toISOString().slice(0, 10)

const addDays = (dateStr, days) => {
  if (!dateStr) return null
  const [y, m, d] = String(dateStr).split('-').map(Number)
  if (!y || !m || !d || isNaN(y) || isNaN(m) || isNaN(d)) return null
  const date = new Date(Date.UTC(y, m - 1, d))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

class MaintenanceService {

  async nextPmId(date = todayStr()) {
    const plantCode = getPlantCode()
    const prefix = `${plantCode ? `${plantCode}-` : ''}PM-${date.replace(/-/g, '')}-`
    const latest = await PlannedMaintenance.findOne({ where: { pmId: { [Op.like]: `${prefix}%` } }, order: [['pmId', 'DESC']], paranoid: false })
    const num = latest ? (parseInt(String(latest.pmId).split('-').pop() || '0', 10) + 1) : 1
    return `${prefix}${String(num).padStart(3, '0')}`
  }

  async nextMaintenanceNo(date = todayStr()) {
    const plantCode = getPlantCode()
    const prefix = `${plantCode ? `${plantCode}-` : ''}MT-${date.replace(/-/g, '')}-`
    const latest = await MaintenanceDetail.findOne({ where: { maintenanceNo: { [Op.like]: `${prefix}%` } }, order: [['maintenanceNo', 'DESC']], paranoid: false })
    const num = latest ? (parseInt(String(latest.maintenanceNo).split('-').pop() || '0', 10) + 1) : 1
    return `${prefix}${String(num).padStart(3, '0')}`
  }

  async applyCompletion(md) {
    const effects = { plannedUpdated: false, machineUpdated: false }
    if (md.plannedMaintenanceId) {
      const pm = await PlannedMaintenance.findByPk(md.plannedMaintenanceId)
      if (pm) {
        const days = FREQ_DAYS[pm.frequency] != null ? FREQ_DAYS[pm.frequency] * (pm.frequencyValue || 1) : null
        await pm.update({
          lastDoneDate: todayStr(),
          nextDueDate: days ? addDays(todayStr(), days) : null,
          status: 'Completed',
        })
        effects.plannedUpdated = true
      }
    }
    const machine = await MachineDetail.findByPk(md.machineId)
    if (machine) {
      await machine.update({ lastMaintenanceDate: todayStr(), status: 'Running' })
      effects.machineUpdated = true
    }
    return effects
  }

  checklistDone(checklist) {
    if (!Array.isArray(checklist) || checklist.length === 0) return true
    return checklist.every((c) => c.isChecked)
  }

  /* ─────────── MACHINE ─────────── */

  async findAllMachines(query) {
    const { search, machineType, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { machineId: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
        { machineType: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (machineType) where.machineType = machineType
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await MachineDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async syncMachinePlans(machine) {
    const types = Array.isArray(machine.maintenanceTypes) ? machine.maintenanceTypes : []
    if (types.length === 0) return 0
    const existing = await PlannedMaintenance.findAll({ where: { machineId: machine.id } })
    const byFreq = new Map(existing.map((p) => [p.frequency, p]))
    let created = 0
    for (const type of types) {
      let plan = byFreq.get(type)
      if (!plan) {
        const base = machine.installationDate || todayStr()
        const days = FREQ_DAYS[type] != null ? FREQ_DAYS[type] : 30
        plan = await PlannedMaintenance.create({
          pmId: await this.nextPmId(),
          machineId: machine.id,
          machineName: machine.machineName,
          maintenanceType: 'Preventive',
          frequency: type,
          frequencyValue: 1,
          checkpoints: [],
          lastDoneDate: machine.installationDate || null,
          nextDueDate: addDays(base, days),
          responsiblePerson: null,
          status: 'Active',
        })
        created += 1
      } else if (!plan.nextDueDate) {
        const base = machine.installationDate || todayStr()
        const days = FREQ_DAYS[type] != null ? FREQ_DAYS[type] * (plan.frequencyValue || 1) : 30
        await plan.update({ nextDueDate: addDays(base, days) })
      }
    }
    return created
  }

  async createMachine(data) {
    const machine = await MachineDetail.create(data)
    await this.syncMachinePlans(machine)
    return machine
  }

  async findMachineById(id) {
    const machine = await MachineDetail.findByPk(id)
    if (!machine) throw new NotFoundError('Machine')
    return machine
  }

  async updateMachine(id, data) {
    const machine = await this.findMachineById(id)
    await machine.update(data)
    await this.syncMachinePlans(machine)
    return machine
  }

  async deleteMachine(id) {
    const machine = await this.findMachineById(id)
    await machine.destroy()
    return { id }
  }

  /* ─────────── PLANNED MAINTENANCE ─────────── */

  async findAllPlannedMaintenances(query) {
    const { search, machineId, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { pmId: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
        { maintenanceType: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (machineId) where.machineId = { [Op.iLike]: `%${machineId}%` }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await PlannedMaintenance.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createPlannedMaintenance(data) {
    const pmId = data.pmId || await this.nextPmId()
    const checkpoints = (Array.isArray(data.checkpoints) ? data.checkpoints : [])
      .map((c, i) => ({ id: c.id || `cp-${Date.now()}-${i}`, text: c.text }))
    const pm = await PlannedMaintenance.create({
      ...data,
      pmId,
      checkpoints,
      status: data.status || 'Active',
    })
    emitEvent('planned_maintenance.created', { pmId: pm.id, pmNumber: pm.pmId, machineName: pm.machineName, frequency: pm.frequency })
    return pm
  }

  async findPlannedMaintenanceById(id) {
    const pm = await PlannedMaintenance.findByPk(id)
    if (!pm) throw new NotFoundError('Planned Maintenance')
    return pm
  }

  async updatePlannedMaintenance(id, data) {
    const pm = await this.findPlannedMaintenanceById(id)
    await pm.update(data)
    return pm
  }

  async deletePlannedMaintenance(id) {
    const pm = await this.findPlannedMaintenanceById(id)
    await pm.destroy()
    return { id }
  }

  /* ─────────── MAINTENANCE DETAIL ─────────── */

  async findAllMaintenanceDetails(query) {
    const { search, machineId, maintenanceType, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { maintenanceNo: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
        { problemDescription: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (machineId) where.machineId = { [Op.iLike]: `%${machineId}%` }
    if (maintenanceType) where.maintenanceType = maintenanceType
    const offset = (page - 1) * limit
    const { rows, count } = await MaintenanceDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaintenanceDetail(data) {
    const maintenanceNo = data.maintenanceNo || await this.nextMaintenanceNo()
    let { checklist, status, plannedMaintenanceId, ...rest } = data
    if (plannedMaintenanceId) {
      const pm = await PlannedMaintenance.findByPk(plannedMaintenanceId)
      if (!pm) throw new AppError(404, 'Selected planned maintenance not found')
      if (!Array.isArray(checklist) || checklist.length === 0) {
        checklist = (pm.checkpoints || []).map((c) => ({ id: c.id, text: c.text, isChecked: false }))
      }
      rest.relatedPmId = rest.relatedPmId || pm.pmId
    }
    if (!status) status = this.checklistDone(checklist) ? 'Completed' : 'In Progress'
    const md = await MaintenanceDetail.create({ ...rest, maintenanceNo, plannedMaintenanceId, checklist, status })
    if (status === 'Completed') {
      md.completedAt = new Date()
      await md.update({ completedAt: md.completedAt })
      await this.applyCompletion(md)
    }
    return md
  }

  async findMaintenanceDetailById(id) {
    const md = await MaintenanceDetail.findByPk(id)
    if (!md) throw new NotFoundError('Maintenance Detail')
    return md
  }

  async updateMaintenanceDetail(id, data) {
    const md = await this.findMaintenanceDetailById(id)
    await md.update(data)
    const status = data.status || md.status
    if (status === 'Completed' && !md.completedAt) {
      await md.update({ completedAt: new Date() })
      await this.applyCompletion(md)
    }
    return md
  }

  async deleteMaintenanceDetail(id) {
    const md = await this.findMaintenanceDetailById(id)
    await md.destroy()
    return { id }
  }

  /* ─────────── SPARES ─────────── */

  async findAllSpares(query) {
    const { search, linkedMachineId, unit, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { sparePartId: { [Op.iLike]: `%${search}%` } },
        { sparePartName: { [Op.iLike]: `%${search}%` } },
        { supplierName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (linkedMachineId) where.linkedMachineId = { [Op.iLike]: `%${linkedMachineId}%` }
    if (unit) where.unit = unit
    const offset = (page - 1) * limit
    const { rows, count } = await SparesManagement.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createSpare(data) {
    return SparesManagement.create(data)
  }

  async findSpareById(id) {
    const spare = await SparesManagement.findByPk(id)
    if (!spare) throw new NotFoundError('Spare')
    return spare
  }

  async updateSpare(id, data) {
    const spare = await this.findSpareById(id)
    await spare.update(data)
    return spare
  }

  async deleteSpare(id) {
    const spare = await this.findSpareById(id)
    await spare.destroy()
    return { id }
  }
}

module.exports = { MaintenanceService, maintenanceService: new MaintenanceService() }
