const { settingsService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')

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
}

module.exports = { SettingsController, settingsController: new SettingsController() }