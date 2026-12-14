const { Op } = require('sequelize')
const { engineeringService } = require('../services')
const { Product, Part, BOM, ProcessDetail, ProcessMachineMapping } = require('../models')
const { sendSuccess } = require('@aerospace/shared-utils')

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id }
}

class EngineeringController {

  /* ─────────── PRODUCT ─────────── */

  async findAllProducts(req, res, next) {
    try { const result = await engineeringService.findAllProducts(req.query); sendSuccess(res, result.data, 'Products fetched') }
    catch (e) { next(e) }
  }
  async createProduct(req, res, next) {
    try { const result = await engineeringService.createProduct(req.body, meta(req)); sendSuccess(res, result, 'Product created', 201) }
    catch (e) { next(e) }
  }
  async findProductById(req, res, next) {
    try { const result = await engineeringService.findProductById(req.params.id); sendSuccess(res, result, 'Product fetched') }
    catch (e) { next(e) }
  }
  async updateProduct(req, res, next) {
    try { const result = await engineeringService.updateProduct(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Product updated') }
    catch (e) { next(e) }
  }
  async activateProductRevision(req, res, next) {
    try { const result = await engineeringService.activateProductRevision(req.params.id); sendSuccess(res, result, 'Revision activated') }
    catch (e) { next(e) }
  }
  async deleteProduct(req, res, next) {
    try { await engineeringService.deleteProduct(req.params.id, meta(req)); sendSuccess(res, null, 'Product deleted') }
    catch (e) { next(e) }
  }
  async getProductOptions(req, res, next) {
    try {
      const rows = await Product.findAll({
        attributes: ['id', 'productNo', 'internalPn', 'name', 'status', 'approvalStatus', 'revision', 'sourceCustomer', 'sourceOrderNumber', 'drawingNo', 'drawingRevision'],
        order: [['productNo', 'ASC']],
      })
      sendSuccess(res, rows, 'Product options fetched')
    } catch (e) { next(e) }
  }

  /* ─────────── PART ─────────── */

  async findAllParts(req, res, next) {
    try { const result = await engineeringService.findAllParts(req.query); sendSuccess(res, result.data, 'Parts fetched') }
    catch (e) { next(e) }
  }
  async createPart(req, res, next) {
    try { const result = await engineeringService.createPart(req.body, meta(req)); sendSuccess(res, result, 'Part created', 201) }
    catch (e) { next(e) }
  }
  async findPartById(req, res, next) {
    try { const result = await engineeringService.findPartById(req.params.id); sendSuccess(res, result, 'Part fetched') }
    catch (e) { next(e) }
  }
  async updatePart(req, res, next) {
    try { const result = await engineeringService.updatePart(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Part updated') }
    catch (e) { next(e) }
  }
  async deletePart(req, res, next) {
    try { await engineeringService.deletePart(req.params.id, meta(req)); sendSuccess(res, null, 'Part deleted') }
    catch (e) { next(e) }
  }
  async getPartOptions(req, res, next) {
    try {
      const rows = await Part.findAll({
        attributes: ['id', 'partNo', 'name', 'revision', 'make', 'manufacturingNo', 'unit'],
        order: [['partNo', 'ASC']],
      })
      sendSuccess(res, rows, 'Part options fetched')
    } catch (e) { next(e) }
  }

  /* ─────────── SUB ASSEMBLY ─────────── */

  async findAllSubAssemblies(req, res, next) {
    try { const result = await engineeringService.findAllSubAssemblies(req.query); sendSuccess(res, result.data, 'Sub Assemblies fetched') }
    catch (e) { next(e) }
  }
  async getSubAssemblyOptions(req, res, next) {
    try {
      const rows = await engineeringService.getSubAssemblyOptions(req.query)
      sendSuccess(res, rows, 'Sub Assy options fetched')
    } catch (e) { next(e) }
  }
  async createSubAssembly(req, res, next) {
    try { const result = await engineeringService.createSubAssembly(req.body, meta(req)); sendSuccess(res, result, 'Sub Assy created', 201) }
    catch (e) { next(e) }
  }
  async findSubAssemblyById(req, res, next) {
    try { const result = await engineeringService.findSubAssemblyById(req.params.id); sendSuccess(res, result, 'Sub Assy fetched') }
    catch (e) { next(e) }
  }
  async updateSubAssembly(req, res, next) {
    try { const result = await engineeringService.updateSubAssembly(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Sub Assy updated') }
    catch (e) { next(e) }
  }
  async activateSubAssemblyRevision(req, res, next) {
    try { const result = await engineeringService.activateSubAssemblyRevision(req.params.id, meta(req)); sendSuccess(res, result, 'Revision activated') }
    catch (e) { next(e) }
  }
  async deleteSubAssembly(req, res, next) {
    try { await engineeringService.deleteSubAssembly(req.params.id, meta(req)); sendSuccess(res, null, 'Sub Assy deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── BOM ─────────── */

  async findAllBOMs(req, res, next) {
    try { const result = await engineeringService.findAllBOMs(req.query); sendSuccess(res, result.data, 'BOMs fetched') }
    catch (e) { next(e) }
  }
  async createBOM(req, res, next) {
    try { const result = await engineeringService.createBOM(req.body, meta(req)); sendSuccess(res, result, 'BOM created', 201) }
    catch (e) { next(e) }
  }
  async findBOMById(req, res, next) {
    try { const result = await engineeringService.findBOMById(req.params.id); sendSuccess(res, result, 'BOM fetched') }
    catch (e) { next(e) }
  }
  async updateBOM(req, res, next) {
    try { const result = await engineeringService.updateBOM(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'BOM updated') }
    catch (e) { next(e) }
  }
  async activateBOMRevision(req, res, next) {
    try { const result = await engineeringService.activateBOMRevision(req.params.id, meta(req)); sendSuccess(res, result, 'Revision activated') }
    catch (e) { next(e) }
  }
  async deleteBOM(req, res, next) {
    try { await engineeringService.deleteBOM(req.params.id, meta(req)); sendSuccess(res, null, 'BOM deleted') }
    catch (e) { next(e) }
  }
  async getBOMOptions(req, res, next) {
    try {
      const includeInactive = req.query.includeInactive === true || req.query.includeInactive === 'true'
      const rows = await BOM.findAll({
        where: { status: includeInactive ? { [Op.ne]: 'Inactive' } : 'Active' },
        attributes: ['id', 'productPartId', 'productPartNo', 'productPartType', 'componentPartId', 'componentPartNo', 'componentPartName', 'quantityRequired', 'unit', 'revision', 'componentRevision', 'subAssemblyId', 'subAssemblyCode', 'subAssemblyName', 'subAssemblyQty', 'sequenceNo', 'status'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows, 'BOM options fetched')
    } catch (e) { next(e) }
  }

  /* ─────────── ENGINEERING CHANGE NOTE ─────────── */

  async findAllEngineeringChangeNotes(req, res, next) {
    try { const result = await engineeringService.findAllEngineeringChangeNotes(req.query); sendSuccess(res, result.data, 'ECNs fetched') }
    catch (e) { next(e) }
  }
  async createEngineeringChangeNote(req, res, next) {
    try { const result = await engineeringService.createEngineeringChangeNote(req.body, meta(req)); sendSuccess(res, result, 'ECN created', 201) }
    catch (e) { next(e) }
  }
  async findEngineeringChangeNoteById(req, res, next) {
    try { const result = await engineeringService.findEngineeringChangeNoteById(req.params.id); sendSuccess(res, result, 'ECN fetched') }
    catch (e) { next(e) }
  }
  async updateEngineeringChangeNote(req, res, next) {
    try { const result = await engineeringService.updateEngineeringChangeNote(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'ECN updated') }
    catch (e) { next(e) }
  }
  async deleteEngineeringChangeNote(req, res, next) {
    try { await engineeringService.deleteEngineeringChangeNote(req.params.id, meta(req)); sendSuccess(res, null, 'ECN deleted') }
    catch (e) { next(e) }
  }
  async approveEngineeringChangeNote(req, res, next) {
    try {
      const result = await engineeringService.approveEngineeringChangeNote(req.params.id, req.user)
      sendSuccess(res, result, 'ECN approved')
    } catch (e) { next(e) }
  }
  async updateEngineeringChangeActionStatus(req, res, next) {
    try {
      const result = await engineeringService.updateEngineeringChangeActionStatus(req.params.id, req.params.actionId, req.body.status, req.user)
      sendSuccess(res, result, 'Action status updated')
    } catch (e) { next(e) }
  }

  /* ─────────── PROCESS DETAIL ─────────── */

  async findAllProcessDetails(req, res, next) {
    try { const result = await engineeringService.findAllProcessDetails(req.query); sendSuccess(res, result.data, 'Process details fetched') }
    catch (e) { next(e) }
  }
  async createProcessDetail(req, res, next) {
    try { const result = await engineeringService.createProcessDetail(req.body, meta(req)); sendSuccess(res, result, 'Process detail created', 201) }
    catch (e) { next(e) }
  }
  async findProcessDetailById(req, res, next) {
    try { const result = await engineeringService.findProcessDetailById(req.params.id); sendSuccess(res, result, 'Process detail fetched') }
    catch (e) { next(e) }
  }
  async updateProcessDetail(req, res, next) {
    try { const result = await engineeringService.updateProcessDetail(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Process detail updated') }
    catch (e) { next(e) }
  }
  async deleteProcessDetail(req, res, next) {
    try { await engineeringService.deleteProcessDetail(req.params.id, meta(req)); sendSuccess(res, null, 'Process detail deleted') }
    catch (e) { next(e) }
  }
  async getProcessDetailOptions(req, res, next) {
    try {
      const rows = await ProcessDetail.findAll({
        attributes: ['id', 'productId', 'operationDetail', 'machine', 'description'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows, 'Process detail options fetched')
    } catch (e) { next(e) }
  }

  /* ─────────── PROCESS MACHINE MAPPING ─────────── */

  async findAllProcessMachineMappings(req, res, next) {
    try { const result = await engineeringService.findAllProcessMachineMappings(req.query); sendSuccess(res, result.data, 'Process machine mappings fetched') }
    catch (e) { next(e) }
  }
  async createProcessMachineMapping(req, res, next) {
    try { const result = await engineeringService.createProcessMachineMapping(req.body, meta(req)); sendSuccess(res, result, 'Process machine mapping created', 201) }
    catch (e) { next(e) }
  }
  async findProcessMachineMappingById(req, res, next) {
    try { const result = await engineeringService.findProcessMachineMappingById(req.params.id); sendSuccess(res, result, 'Process machine mapping fetched') }
    catch (e) { next(e) }
  }
  async updateProcessMachineMapping(req, res, next) {
    try { const result = await engineeringService.updateProcessMachineMapping(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Process machine mapping updated') }
    catch (e) { next(e) }
  }
  async deleteProcessMachineMapping(req, res, next) {
    try { await engineeringService.deleteProcessMachineMapping(req.params.id, meta(req)); sendSuccess(res, null, 'Process machine mapping deleted') }
    catch (e) { next(e) }
  }
  async getProcessMachineMappingOptions(req, res, next) {
    try {
      const rows = await ProcessMachineMapping.findAll({
        attributes: ['id', 'productId', 'productNumber', 'operationDetail', 'machineName', 'machineId', 'alternativeMachines'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows, 'Process machine mapping options fetched')
    } catch (e) { next(e) }
  }
  /* ─────────── PROJECT ─────────── */

  async findAllProjects(req, res, next) {
    try { const result = await engineeringService.findAllProjects(req.query); sendSuccess(res, result, 'Projects fetched') }
    catch (e) { next(e) }
  }
  async createProject(req, res, next) {
    try { const result = await engineeringService.createProject(req.body, meta(req)); sendSuccess(res, result, 'Project created', 201) }
    catch (e) { next(e) }
  }
  async findProjectById(req, res, next) {
    try { const result = await engineeringService.findProjectById(req.params.id); sendSuccess(res, result, 'Project fetched') }
    catch (e) { next(e) }
  }
  async updateProject(req, res, next) {
    try { const result = await engineeringService.updateProject(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Project updated') }
    catch (e) { next(e) }
  }
  async deleteProject(req, res, next) {
    try { await engineeringService.deleteProject(req.params.id, meta(req)); sendSuccess(res, null, 'Project deleted') }
    catch (e) { next(e) }
  }

  async getStats(req, res, next) {
    try { const result = await engineeringService.getStats(req.query); sendSuccess(res, result, 'Engineering stats fetched') }
    catch (e) { next(e) }
  }
}

module.exports = { EngineeringController, engineeringController: new EngineeringController() }
