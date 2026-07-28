const { Op } = require('sequelize')
const { RouteCard, RouteCardLine, MachineSchedule, LogEntry, FixtureDetail } = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

class ProductionService {

  /* ─────────── ROUTE CARD ─────────── */

  async findAllRouteCards(query) {
    const { search, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { routeCardNo: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await RouteCard.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createRouteCard(data) {
    return RouteCard.create(data)
  }

  async findRouteCardById(id) {
    const card = await RouteCard.findByPk(id)
    if (!card) throw new NotFoundError('Route Card')
    return card
  }

  async updateRouteCard(id, data) {
    const card = await this.findRouteCardById(id)
    await card.update(data)
    return card
  }

  async deleteRouteCard(id) {
    const card = await this.findRouteCardById(id)
    await card.destroy()
    return { id }
  }

  /* ─────────── ROUTE CARD LINE ─────────── */

  async findAllRouteCardLines(query) {
    const { search, routeCardId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { operationDetail: { [Op.iLike]: `%${search}%` } },
        { machineAssigned: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (routeCardId) where.routeCardId = routeCardId
    const offset = (page - 1) * limit
    const { rows, count } = await RouteCardLine.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['sequenceNo', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createRouteCardLine(data) {
    return RouteCardLine.create(data)
  }

  async findRouteCardLineById(id) {
    const line = await RouteCardLine.findByPk(id)
    if (!line) throw new NotFoundError('Route Card Line')
    return line
  }

  async updateRouteCardLine(id, data) {
    const line = await this.findRouteCardLineById(id)
    await line.update(data)
    return line
  }

  async deleteRouteCardLine(id) {
    const line = await this.findRouteCardLineById(id)
    await line.destroy()
    return { id }
  }

  /* ─────────── MACHINE SCHEDULE ─────────── */

  async findAllMachineSchedules(query) {
    const { search, machineName, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { scheduleId: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (machineName) where.machineName = { [Op.iLike]: `%${machineName}%` }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await MachineSchedule.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['scheduledDate', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMachineSchedule(data) {
    return MachineSchedule.create(data)
  }

  async findMachineScheduleById(id) {
    const schedule = await MachineSchedule.findByPk(id)
    if (!schedule) throw new NotFoundError('Machine Schedule')
    return schedule
  }

  async updateMachineSchedule(id, data) {
    const schedule = await this.findMachineScheduleById(id)
    await schedule.update(data)
    return schedule
  }

  async deleteMachineSchedule(id) {
    const schedule = await this.findMachineScheduleById(id)
    await schedule.destroy()
    return { id }
  }

  /* ─────────── LOG ENTRY ─────────── */

  async findAllLogEntries(query) {
    const { search, routeCardNo, operatorName, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { logNo: { [Op.iLike]: `%${search}%` } },
        { routeCardNo: { [Op.iLike]: `%${search}%` } },
        { operatorName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (routeCardNo) where.routeCardNo = { [Op.iLike]: `%${routeCardNo}%` }
    if (operatorName) where.operatorName = { [Op.iLike]: `%${operatorName}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await LogEntry.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createLogEntry(data) {
    return LogEntry.create(data)
  }

  async findLogEntryById(id) {
    const entry = await LogEntry.findByPk(id)
    if (!entry) throw new NotFoundError('Log Entry')
    return entry
  }

  async updateLogEntry(id, data) {
    const entry = await this.findLogEntryById(id)
    await entry.update(data)
    return entry
  }

  async deleteLogEntry(id) {
    const entry = await this.findLogEntryById(id)
    await entry.destroy()
    return { id }
  }

  /* ─────────── FIXTURE DETAIL ─────────── */

  async findAllFixtureDetails(query) {
    const { search, condition, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { fixtureId: { [Op.iLike]: `%${search}%` } },
        { fixtureName: { [Op.iLike]: `%${search}%` } },
        { linkedPartNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (condition) where.condition = condition
    const offset = (page - 1) * limit
    const { rows, count } = await FixtureDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['fixtureName', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFixtureDetail(data) {
    return FixtureDetail.create(data)
  }

  async findFixtureDetailById(id) {
    const detail = await FixtureDetail.findByPk(id)
    if (!detail) throw new NotFoundError('Fixture Detail')
    return detail
  }

  async updateFixtureDetail(id, data) {
    const detail = await this.findFixtureDetailById(id)
    await detail.update(data)
    return detail
  }

  async deleteFixtureDetail(id) {
    const detail = await this.findFixtureDetailById(id)
    await detail.destroy()
    return { id }
  }
}

module.exports = { ProductionService, productionService: new ProductionService() }
