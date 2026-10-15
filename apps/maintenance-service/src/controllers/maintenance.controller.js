const { maintenanceService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { MachineDetail, PlannedMaintenance, SparesManagement } = require('../models')

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id }
}

class MaintenanceController {

  /* ─────────── OPTIONS (lightweight pickers) ─────────── */

  async getMachineOptions(_req, res, next) {
    try {
      const rows = await MachineDetail.findAll({
        attributes: ['id', 'machineId', 'machineName', 'machineType', 'makeModel'],
        order: [['machineName', 'ASC']],
      })
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  async getSpareOptions(_req, res, next) {
    try {
      const rows = await SparesManagement.findAll({
        attributes: ['id', 'sparePartId', 'sparePartName'],
        order: [['sparePartName', 'ASC']],
      })
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  async getPlannedMaintenanceOptions(_req, res, next) {
    try {
      const rows = await PlannedMaintenance.findAll({
        attributes: ['id', 'pmId', 'maintenanceType', 'machineId', 'machineName'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  /* ─────────── MACHINE ─────────── */

  async findAllMachines(req, res, next) {
    try { const result = await maintenanceService.findAllMachines(req.query); sendSuccess(res, result.data, 'Machines fetched') }
    catch (e) { next(e) }
  }
  async createMachine(req, res, next) {
    try { const result = await maintenanceService.createMachine(req.body, meta(req)); sendSuccess(res, result, 'Machine created', 201) }
    catch (e) { next(e) }
  }
  async findMachineById(req, res, next) {
    try { const result = await maintenanceService.findMachineById(req.params.id); sendSuccess(res, result, 'Machine fetched') }
    catch (e) { next(e) }
  }
  async updateMachine(req, res, next) {
    try { const result = await maintenanceService.updateMachine(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Machine updated') }
    catch (e) { next(e) }
  }
  async deleteMachine(req, res, next) {
    try { await maintenanceService.deleteMachine(req.params.id, meta(req)); sendSuccess(res, null, 'Machine deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── PLANNED MAINTENANCE ─────────── */

  async findAllPlannedMaintenances(req, res, next) {
    try { const result = await maintenanceService.findAllPlannedMaintenances(req.query); sendSuccess(res, result.data, 'Planned maintenances fetched') }
    catch (e) { next(e) }
  }
  async createPlannedMaintenance(req, res, next) {
    try { const result = await maintenanceService.createPlannedMaintenance(req.body, meta(req)); sendSuccess(res, result, 'Planned maintenance created', 201) }
    catch (e) { next(e) }
  }
  async findPlannedMaintenanceById(req, res, next) {
    try { const result = await maintenanceService.findPlannedMaintenanceById(req.params.id); sendSuccess(res, result, 'Planned maintenance fetched') }
    catch (e) { next(e) }
  }
  async updatePlannedMaintenance(req, res, next) {
    try { const result = await maintenanceService.updatePlannedMaintenance(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Planned maintenance updated') }
    catch (e) { next(e) }
  }
  async deletePlannedMaintenance(req, res, next) {
    try { await maintenanceService.deletePlannedMaintenance(req.params.id, meta(req)); sendSuccess(res, null, 'Planned maintenance deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MAINTENANCE DETAIL ─────────── */

  async findAllMaintenanceDetails(req, res, next) {
    try { const result = await maintenanceService.findAllMaintenanceDetails(req.query); sendSuccess(res, result.data, 'Maintenance details fetched') }
    catch (e) { next(e) }
  }
  async createMaintenanceDetail(req, res, next) {
    try { const result = await maintenanceService.createMaintenanceDetail(req.body, meta(req)); sendSuccess(res, result, 'Maintenance detail created', 201) }
    catch (e) { next(e) }
  }
  async findMaintenanceDetailById(req, res, next) {
    try { const result = await maintenanceService.findMaintenanceDetailById(req.params.id); sendSuccess(res, result, 'Maintenance detail fetched') }
    catch (e) { next(e) }
  }
  async updateMaintenanceDetail(req, res, next) {
    try { const result = await maintenanceService.updateMaintenanceDetail(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Maintenance detail updated') }
    catch (e) { next(e) }
  }
  async deleteMaintenanceDetail(req, res, next) {
    try { await maintenanceService.deleteMaintenanceDetail(req.params.id, meta(req)); sendSuccess(res, null, 'Maintenance detail deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── SPARES ─────────── */

  async findAllSpares(req, res, next) {
    try { const result = await maintenanceService.findAllSpares(req.query); sendSuccess(res, result.data, 'Spares fetched') }
    catch (e) { next(e) }
  }
  async createSpare(req, res, next) {
    try { const result = await maintenanceService.createSpare(req.body, meta(req)); sendSuccess(res, result, 'Spare created', 201) }
    catch (e) { next(e) }
  }
  async findSpareById(req, res, next) {
    try { const result = await maintenanceService.findSpareById(req.params.id); sendSuccess(res, result, 'Spare fetched') }
    catch (e) { next(e) }
  }
  async updateSpare(req, res, next) {
    try { const result = await maintenanceService.updateSpare(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Spare updated') }
    catch (e) { next(e) }
  }
  async deleteSpare(req, res, next) {
    try { await maintenanceService.deleteSpare(req.params.id, meta(req)); sendSuccess(res, null, 'Spare deleted') }
    catch (e) { next(e) }
  }
}

module.exports = { MaintenanceController, maintenanceController: new MaintenanceController() }
