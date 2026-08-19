const { Op } = require('sequelize')
const { SupplierScope, CustomerSegment } = require('../models')
const { NotFoundError, ValidationError } = require('@aerospace/shared-utils')

class SettingsService {
  /* ─────────── SUPPLIER SCOPE ─────────── */

  async findAllSupplierScopes(query) {
    const { search, isActive, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await SupplierScope.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['name', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createSupplierScope(data) {
    return SupplierScope.create(data)
  }

  async findSupplierScopeById(id) {
    const scope = await SupplierScope.findByPk(id)
    if (!scope) throw new NotFoundError('Supplier Scope')
    return scope
  }

  async updateSupplierScope(id, data) {
    const scope = await this.findSupplierScopeById(id)
    if (scope.locked) throw new ValidationError('This scope is a system scope (only for Spares Supplier) and cannot be edited')
    await scope.update(data)
    return scope
  }

  async deleteSupplierScope(id) {
    const scope = await this.findSupplierScopeById(id)
    if (scope.locked) throw new ValidationError('This scope is a system scope (only for Spares Supplier) and cannot be deleted')
    await scope.destroy()
    return { id }
  }

  /* ─────────── CUSTOMER SEGMENT ─────────── */

  async findAllCustomerSegments(query) {
    const { search, isActive, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await CustomerSegment.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['name', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCustomerSegment(data) {
    return CustomerSegment.create(data)
  }

  async findCustomerSegmentById(id) {
    const segment = await CustomerSegment.findByPk(id)
    if (!segment) throw new NotFoundError('Customer Segment')
    return segment
  }

  async updateCustomerSegment(id, data) {
    const segment = await this.findCustomerSegmentById(id)
    await segment.update(data)
    return segment
  }

  async deleteCustomerSegment(id) {
    const segment = await this.findCustomerSegmentById(id)
    await segment.destroy()
    return { id }
  }
}

module.exports = { SettingsService, settingsService: new SettingsService() }