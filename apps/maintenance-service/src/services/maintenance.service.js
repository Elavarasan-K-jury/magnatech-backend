const { Op } = require('sequelize')
const { MachineDetail, PlannedMaintenance, MaintenanceDetail, SparesManagement } = require('../models')
const { NotFoundError } = require('@aerospace/shared-utils')

class MaintenanceService {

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
    const { rows, count } = await MachineDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['machineName', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMachine(data) {
    return MachineDetail.create(data)
  }

  async findMachineById(id) {
    const machine = await MachineDetail.findByPk(id)
    if (!machine) throw new NotFoundError('Machine')
    return machine
  }

  async updateMachine(id, data) {
    const machine = await this.findMachineById(id)
    await machine.update(data)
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
    const { rows, count } = await PlannedMaintenance.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['nextDueDate', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createPlannedMaintenance(data) {
    return PlannedMaintenance.create(data)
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
    const { rows, count } = await MaintenanceDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaintenanceDetail(data) {
    return MaintenanceDetail.create(data)
  }

  async findMaintenanceDetailById(id) {
    const md = await MaintenanceDetail.findByPk(id)
    if (!md) throw new NotFoundError('Maintenance Detail')
    return md
  }

  async updateMaintenanceDetail(id, data) {
    const md = await this.findMaintenanceDetailById(id)
    await md.update(data)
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
    const { rows, count } = await SparesManagement.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['sparePartName', 'ASC']] })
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
