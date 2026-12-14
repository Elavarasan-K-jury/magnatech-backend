const { settingsService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { SkillMatrixField } = require('../models')

class SettingsController {
  /* ─────────── SUPPLIER SCOPE ─────────── */

  async findAllSupplierScopes(req, res, next) {
    try { const result = await settingsService.findAllSupplierScopes(req.query); sendSuccess(res, result.data, 'Supplier scopes fetched') }
    catch (e) { next(e) }
  }

  async createSupplierScope(req, res, next) {
    try { const result = await settingsService.createSupplierScope(req.body); sendSuccess(res, result, 'Supplier scope created', 201) }
    catch (e) { next(e) }
  }

  async findSupplierScopeById(req, res, next) {
    try { const result = await settingsService.findSupplierScopeById(req.params.id); sendSuccess(res, result, 'Supplier scope fetched') }
    catch (e) { next(e) }
  }

  async updateSupplierScope(req, res, next) {
    try { const result = await settingsService.updateSupplierScope(req.params.id, req.body); sendSuccess(res, result, 'Supplier scope updated') }
    catch (e) { next(e) }
  }

  async deleteSupplierScope(req, res, next) {
    try { await settingsService.deleteSupplierScope(req.params.id); sendSuccess(res, null, 'Supplier scope deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── CUSTOMER SEGMENT ─────────── */

  async findAllCustomerSegments(req, res, next) {
    try { const result = await settingsService.findAllCustomerSegments(req.query); sendSuccess(res, result.data, 'Customer segments fetched') }
    catch (e) { next(e) }
  }

  async createCustomerSegment(req, res, next) {
    try { const result = await settingsService.createCustomerSegment(req.body); sendSuccess(res, result, 'Customer segment created', 201) }
    catch (e) { next(e) }
  }

  async findCustomerSegmentById(req, res, next) {
    try { const result = await settingsService.findCustomerSegmentById(req.params.id); sendSuccess(res, result, 'Customer segment fetched') }
    catch (e) { next(e) }
  }

  async updateCustomerSegment(req, res, next) {
    try { const result = await settingsService.updateCustomerSegment(req.params.id, req.body); sendSuccess(res, result, 'Customer segment updated') }
    catch (e) { next(e) }
  }

  async deleteCustomerSegment(req, res, next) {
    try { await settingsService.deleteCustomerSegment(req.params.id); sendSuccess(res, null, 'Customer segment deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MACHINE TYPE ─────────── */

  async findAllMachineTypes(req, res, next) {
    try { const result = await settingsService.findAllMachineTypes(req.query); sendSuccess(res, result.data, 'Machine types fetched') }
    catch (e) { next(e) }
  }

  async createMachineType(req, res, next) {
    try { const result = await settingsService.createMachineType(req.body); sendSuccess(res, result, 'Machine type created', 201) }
    catch (e) { next(e) }
  }

  async findMachineTypeById(req, res, next) {
    try { const result = await settingsService.findMachineTypeById(req.params.id); sendSuccess(res, result, 'Machine type fetched') }
    catch (e) { next(e) }
  }

  async updateMachineType(req, res, next) {
    try { const result = await settingsService.updateMachineType(req.params.id, req.body); sendSuccess(res, result, 'Machine type updated') }
    catch (e) { next(e) }
  }

  async deleteMachineType(req, res, next) {
    try { await settingsService.deleteMachineType(req.params.id); sendSuccess(res, null, 'Machine type deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── UNIT ─────────── */

  async findAllUnits(req, res, next) {
    try { const result = await settingsService.findAllUnits(req.query); sendSuccess(res, result.data, 'Units fetched') }
    catch (e) { next(e) }
  }

  async createUnit(req, res, next) {
    try { const result = await settingsService.createUnit(req.body); sendSuccess(res, result, 'Unit created', 201) }
    catch (e) { next(e) }
  }

  async findUnitById(req, res, next) {
    try { const result = await settingsService.findUnitById(req.params.id); sendSuccess(res, result, 'Unit fetched') }
    catch (e) { next(e) }
  }

  async updateUnit(req, res, next) {
    try { const result = await settingsService.updateUnit(req.params.id, req.body); sendSuccess(res, result, 'Unit updated') }
    catch (e) { next(e) }
  }

  async deleteUnit(req, res, next) {
    try { await settingsService.deleteUnit(req.params.id); sendSuccess(res, null, 'Unit deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── NAME CONFIGURATION ─────────── */

  async findAllNameConfigurations(req, res, next) {
    try { const result = await settingsService.findAllNameConfigurations(); sendSuccess(res, result, 'Name configurations fetched') }
    catch (e) { next(e) }
  }

  async updateNameConfigurations(req, res, next) {
    try { const result = await settingsService.updateNameConfigurations(req.body.configurations); sendSuccess(res, result, 'Name configurations updated') }
    catch (e) { next(e) }
  }

  async resetNameConfigurations(req, res, next) {
    try { const result = await settingsService.resetNameConfigurations(); sendSuccess(res, result, 'Name configurations reset to defaults') }
    catch (e) { next(e) }
  }

  /* ─────────── DOCUMENT SERIES ─────────── */

  async findAllDocumentSeries(req, res, next) {
    try { sendSuccess(res, await settingsService.findAllDocumentSeries(), 'Document series fetched') }
    catch (e) { next(e) }
  }

  async createDocumentSeries(req, res, next) {
    try { sendSuccess(res, await settingsService.createDocumentSeries(req.body), 'Document series created', 201) }
    catch (e) { next(e) }
  }

  async updateDocumentSeries(req, res, next) {
    try { sendSuccess(res, await settingsService.updateDocumentSeries(req.params.moduleKey, req.body), 'Document series updated') }
    catch (e) { next(e) }
  }

  async resetDocumentSeries(req, res, next) {
    try { sendSuccess(res, await settingsService.resetDocumentSeries(req.params.moduleKey), 'Document series reset to default') }
    catch (e) { next(e) }
  }

  async resolveDocumentSeries(req, res, next) {
    try {
      const result = await settingsService.resolveDocumentSeries(req.params.moduleKey)
      if (!result) return res.status(404).json({ success: false, message: 'Document series module not found' })
      sendSuccess(res, result, 'Document series resolved')
    } catch (e) { next(e) }
  }

  /* ─────────── COMPANY ─────────── */

  async getCompany(req, res, next) {
    try { const result = await settingsService.getCompany(); sendSuccess(res, result, 'Company details fetched') }
    catch (e) { next(e) }
  }

  async updateCompany(req, res, next) {
    try { const result = await settingsService.updateCompany(req.body); sendSuccess(res, result, 'Company details updated') }
    catch (e) { next(e) }
  }

  async getBranding(req, res, next) {
    try { const result = await settingsService.getBranding(); sendSuccess(res, result, 'Branding fetched') }
    catch (e) { next(e) }
  }

  /* ─────────── SKILL MATRIX FIELDS ─────────── */

  async getOptions(_req, res, next) {
    try { sendSuccess(res, await SkillMatrixField.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] })) }
    catch (e) { next(e) }
  }

  async findAllSkillMatrixFields(req, res, next) {
    try { const result = await settingsService.findAllSkillMatrixFields(req.query); sendSuccess(res, result.data, 'Skill matrix fields fetched') }
    catch (e) { next(e) }
  }

  async createSkillMatrixField(req, res, next) {
    try { const result = await settingsService.createSkillMatrixField(req.body); sendSuccess(res, result, 'Skill matrix field created', 201) }
    catch (e) { next(e) }
  }

  async findSkillMatrixFieldById(req, res, next) {
    try { const result = await settingsService.findSkillMatrixFieldById(req.params.id); sendSuccess(res, result, 'Skill matrix field fetched') }
    catch (e) { next(e) }
  }

  async updateSkillMatrixField(req, res, next) {
    try { const result = await settingsService.updateSkillMatrixField(req.params.id, req.body); sendSuccess(res, result, 'Skill matrix field updated') }
    catch (e) { next(e) }
  }

  async deleteSkillMatrixField(req, res, next) {
    try { await settingsService.deleteSkillMatrixField(req.params.id); sendSuccess(res, null, 'Skill matrix field deleted') }
    catch (e) { next(e) }
  }
}

module.exports = { SettingsController, settingsController: new SettingsController() }