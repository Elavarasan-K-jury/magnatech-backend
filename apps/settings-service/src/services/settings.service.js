const { Op } = require('sequelize')
const { SupplierScope, CustomerSegment, NameConfiguration, DocumentSeries, MachineType, Unit, Company, SkillMatrixField, sequelize } = require('../models')
const { DOCUMENT_SERIES_CATALOG, DOCUMENT_SERIES_BY_KEY, formatDocumentSeries, cleanPart } = require('../utils/document-series-catalog')
const { NotFoundError, ValidationError } = require('@aerospace/shared-utils')

function unitCodeWhere(code, excludeId) {
  const clauses = [sequelize.where(sequelize.fn('lower', sequelize.col('code')), String(code).trim().toLowerCase())]
  if (excludeId) clauses.push({ id: { [Op.ne]: excludeId } })
  return { [Op.and]: clauses }
}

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
    const { rows, count } = await SupplierScope.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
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
    const { rows, count } = await CustomerSegment.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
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

  /* ─────────── MACHINE TYPE ─────────── */

  async findAllMachineTypes(query) {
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
    const { rows, count } = await MachineType.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMachineType(data) {
    return MachineType.create(data)
  }

  async findMachineTypeById(id) {
    const mt = await MachineType.findByPk(id)
    if (!mt) throw new NotFoundError('Machine Type')
    return mt
  }

  async updateMachineType(id, data) {
    const mt = await this.findMachineTypeById(id)
    await mt.update(data)
    return mt
  }

  async deleteMachineType(id) {
    const mt = await this.findMachineTypeById(id)
    await mt.destroy()
    return { id }
  }

  /* ─────────── UNIT ─────────── */

  async findAllUnits(query) {
    const { search, category, isActive, page = 1, limit = 500 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { code: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { symbol: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (category) where.category = category
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await Unit.findAndCountAll({
      where,
      offset,
      limit: parseInt(limit, 10),
      order: [['category', 'ASC'], ['sortOrder', 'ASC'], ['name', 'ASC']],
    })
    return { data: rows, total: count, page: parseInt(page, 10), limit: parseInt(limit, 10) }
  }

  async createUnit(data) {
    const code = String(data.code || '').trim()
    const name = String(data.name || '').trim()
    const existing = await Unit.findOne({ where: unitCodeWhere(code) })
    if (existing) throw new ValidationError(`A unit with code "${code}" already exists`)
    return Unit.create({
      code,
      name,
      symbol: data.symbol ? String(data.symbol).trim() : null,
      category: data.category ? String(data.category).trim() : 'Other',
      sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : 0,
      isActive: data.isActive !== false,
      isSystem: false,
    })
  }

  async findUnitById(id) {
    const unit = await Unit.findByPk(id)
    if (!unit) throw new NotFoundError('Unit')
    return unit
  }

  async updateUnit(id, data) {
    const unit = await this.findUnitById(id)
    const next = { ...data }
    if (data.code !== undefined) {
      const code = String(data.code).trim()
      if (unit.isSystem && code !== unit.code) throw new ValidationError('System unit codes cannot be changed')
      const existing = await Unit.findOne({ where: unitCodeWhere(code, id) })
      if (existing) throw new ValidationError(`A unit with code "${code}" already exists`)
      next.code = code
    }
    if (data.name !== undefined) next.name = String(data.name).trim()
    if (data.symbol !== undefined) next.symbol = data.symbol ? String(data.symbol).trim() : null
    if (data.category !== undefined) next.category = data.category ? String(data.category).trim() : 'Other'
    await unit.update(next)
    return unit
  }

  async deleteUnit(id) {
    const unit = await this.findUnitById(id)
    if (unit.isSystem) throw new ValidationError('System units cannot be deleted; deactivate them instead')
    await unit.destroy()
    return { id }
  }

  /* ─────────── NAME CONFIGURATION ─────────── */

  DEFAULT_NAMES = [
    { section: 'Quality', key: 'quality_plan', defaultName: 'Quality Plan', displayName: 'Quality Plan' },
    { section: 'Quality', key: 'incoming_inspection', defaultName: 'Incoming Inspection', displayName: 'Incoming Inspection' },
    { section: 'Quality', key: 'inprocess_inspection', defaultName: 'In-process Inspection', displayName: 'In-process Inspection' },
    { section: 'Quality', key: 'final_inspection', defaultName: 'Final Inspection', displayName: 'Final Inspection' },
    { section: 'Quality', key: 'non_conformance', defaultName: 'Non-Conformance', displayName: 'Non-Conformance' },
    { section: 'Quality', key: 'customer_complaint', defaultName: 'Customer Complaint', displayName: 'Customer Complaint' },
    { section: 'Quality', key: 'fai_report', defaultName: 'FAI Report', displayName: 'FAI Report' },
    { section: 'Quality', key: 'dimension_report', defaultName: 'Dimension Report', displayName: 'Dimension Report' },
    { section: 'Quality', key: 'instrument', defaultName: 'Instrument', displayName: 'Instrument' },
    { section: 'Quality', key: 'calibration_plan', defaultName: 'Calibration Plan', displayName: 'Calibration Plan' },
    { section: 'Quality', key: 'traceability', defaultName: 'Traceability', displayName: 'Traceability' },
    { section: 'Sales', key: 'customer_detail', defaultName: 'Customer Detail', displayName: 'Customer Detail' },
    { section: 'Sales', key: 'quotation', defaultName: 'Quotation', displayName: 'Quotation' },
    { section: 'Sales', key: 'customer_order', defaultName: 'Customer Order', displayName: 'Customer Order' },
    { section: 'Sales', key: 'work_order', defaultName: 'Work Order / Sale Order', displayName: 'Work Order / Sale Order' },
    { section: 'Sales', key: 'sale_invoice', defaultName: 'Sale Invoice', displayName: 'Sale Invoice' },
    { section: 'Design', key: 'design_input_report', defaultName: 'Design Input Report', displayName: 'Design Input Report' },
    { section: 'Design', key: 'design_plan_review', defaultName: 'Design Development Plan Review', displayName: 'Design Development Plan Review' },
    { section: 'Design', key: 'design_output_document', defaultName: 'Design Development Output Document List', displayName: 'Design Development Output Document List' },
    { section: 'Material', key: 'supplier_detail', defaultName: 'Supplier Detail', displayName: 'Supplier Detail' },
    { section: 'Material', key: 'purchase_order', defaultName: 'Purchase Order', displayName: 'Purchase Order' },
    { section: 'Material', key: 'material_inward', defaultName: 'Material Inward', displayName: 'Material Inward' },
    { section: 'Material', key: 'stock_register', defaultName: 'Stock Register', displayName: 'Stock Register' },
    { section: 'Material', key: 'material_issue', defaultName: 'Material Issue', displayName: 'Material Issue' },
    { section: 'Material', key: 'material_returned', defaultName: 'Material Returned', displayName: 'Material Returned' },
    { section: 'Material', key: 'rejection_return', defaultName: 'Rejection Return', displayName: 'Rejection Return' },
    { section: 'Production', key: 'batches', defaultName: 'Batches', displayName: 'Batches' },
    { section: 'Production', key: 'route_card', defaultName: 'Route Card', displayName: 'Route Card' },
    { section: 'Production', key: 'material_requisition', defaultName: 'Material Requisition', displayName: 'Material Requisition' },
    { section: 'Production', key: 'material_returned_note', defaultName: 'Material Returned Note', displayName: 'Material Returned Note' },
    { section: 'Production', key: 'machine_schedule', defaultName: 'Machine Schedule', displayName: 'Machine Schedule' },
    { section: 'Production', key: 'log_entry', defaultName: 'Log Entry', displayName: 'Log Entry' },
    { section: 'Production', key: 'fixture_detail', defaultName: 'Fixture Detail', displayName: 'Fixture Detail' },
    { section: 'Production', key: 'tools', defaultName: 'Tools', displayName: 'Tools' },
    { section: 'Maintenance', key: 'machine_detail', defaultName: 'Machine Detail', displayName: 'Machine Detail' },
    { section: 'Maintenance', key: 'planned_maintenance', defaultName: 'Planned Maintenance', displayName: 'Planned Maintenance' },
    { section: 'Maintenance', key: 'maintenance_detail', defaultName: 'Maintenance Detail', displayName: 'Maintenance Detail' },
    { section: 'Maintenance', key: 'spares_management', defaultName: 'Spares Management', displayName: 'Spares Management' },
    { section: 'Training', key: 'training_items', defaultName: 'Training Items', displayName: 'Training Items' },
    { section: 'Training', key: 'training_plans', defaultName: 'Training Plans', displayName: 'Training Plans' },
    { section: 'Training', key: 'training_assignments', defaultName: 'Assign Training', displayName: 'Assign Training' },
    { section: 'Training', key: 'skill_matrix', defaultName: 'Skill Matrix', displayName: 'Skill Matrix' },
    { section: 'Training', key: 'competency', defaultName: 'Competency', displayName: 'Competency' },
    { section: 'Settings', key: 'skill_matrix_fields', defaultName: 'Matrix Skills', displayName: 'Matrix Skills' },
    { section: 'Engineering', key: 'projects', defaultName: 'Projects', displayName: 'Projects' },
    { section: 'Engineering', key: 'product_detail', defaultName: 'Product Detail', displayName: 'Product Detail' },
    { section: 'Engineering', key: 'raw_material', defaultName: 'Raw Material Details', displayName: 'Raw Material Details' },
    { section: 'Engineering', key: 'bom', defaultName: 'BOM', displayName: 'BOM' },
    { section: 'Engineering', key: 'ecn', defaultName: 'Engineering Change Note', displayName: 'Engineering Change Note' },
    { section: 'Engineering', key: 'ecn_review', defaultName: 'Engineering Change Note Review', displayName: 'Engineering Change Note Review' },
    { section: 'Engineering', key: 'process_detail', defaultName: 'Process Detail', displayName: 'Process Detail' },
    { section: 'Engineering', key: 'process_machine_mapping', defaultName: 'Process & Machine Mapping', displayName: 'Process & Machine Mapping' },
    { section: 'Sidebar', key: 'section_sales', defaultName: 'Sales / Marketing', displayName: 'Sales / Marketing' },
    { section: 'Sidebar', key: 'section_design', defaultName: 'Design & Development', displayName: 'Design & Development' },
    { section: 'Sidebar', key: 'section_material', defaultName: 'Material Management', displayName: 'Material Management' },
    { section: 'Sidebar', key: 'section_production', defaultName: 'Production', displayName: 'Production' },
    { section: 'Sidebar', key: 'section_maintenance', defaultName: 'Maintenance', displayName: 'Maintenance' },
    { section: 'Sidebar', key: 'section_quality', defaultName: 'Quality', displayName: 'Quality' },
    { section: 'Sidebar', key: 'section_training', defaultName: 'Training & Competency', displayName: 'Training & Competency' },
    { section: 'Sidebar', key: 'section_engineering', defaultName: 'Engineering / Planning', displayName: 'Engineering / Planning' },
    { section: 'Sidebar', key: 'section_admin', defaultName: 'Administration', displayName: 'Administration' },
    { section: 'Sidebar', key: 'section_settings', defaultName: 'Setting', displayName: 'Setting' },
    { section: 'System', key: 'security_settings', defaultName: 'Security Settings', displayName: 'Security Settings' },
    { section: 'System', key: 'performance_monitoring', defaultName: 'Performance Monitoring', displayName: 'Performance Monitoring' },
    { section: 'System', key: 'storage_configuration', defaultName: 'Storage Configuration', displayName: 'Storage Configuration' },
  ]

  async findAllNameConfigurations() {
    let rows = await NameConfiguration.findAll({ order: [['section', 'ASC'], ['key', 'ASC']] })
    if (rows.length === 0) {
      await NameConfiguration.bulkCreate(this.DEFAULT_NAMES)
      rows = await NameConfiguration.findAll({ order: [['section', 'ASC'], ['key', 'ASC']] })
    }
    const existing = new Set(rows.map((r) => r.key))
    const missing = this.DEFAULT_NAMES.filter((d) => !existing.has(d.key))
    if (missing.length > 0) {
      await NameConfiguration.bulkCreate(missing)
      rows = await NameConfiguration.findAll({ order: [['section', 'ASC'], ['key', 'ASC']] })
    }
    return rows
  }

  async updateNameConfigurations(configurations) {
    for (const { key, displayName } of configurations) {
      await NameConfiguration.update({ displayName }, { where: { key } })
    }
    return this.findAllNameConfigurations()
  }

  async resetNameConfigurations() {
    for (const def of this.DEFAULT_NAMES) {
      const existing = await NameConfiguration.findOne({ where: { key: def.key } })
      if (existing) {
        await existing.update({ defaultName: def.defaultName, displayName: def.displayName })
      } else {
        await NameConfiguration.create({ section: def.section, key: def.key, defaultName: def.defaultName, displayName: def.displayName })
      }
    }
    return this.findAllNameConfigurations()
  }

  /* ─────────── DOCUMENT SERIES ─────────── */

  serializeDocumentSeries(row) {
    const json = row.toJSON ? row.toJSON() : row
    return { ...json, series: formatDocumentSeries(json) }
  }

  async ensureDocumentSeries() {
    for (const def of DOCUMENT_SERIES_CATALOG) {
      await DocumentSeries.findOrCreate({
        where: { moduleKey: def.moduleKey },
        defaults: {
          moduleKey: def.moduleKey,
          moduleName: def.moduleName,
          section: def.section,
          prefix: def.prefix || null,
          number: def.number,
          suffix: def.suffix || null,
        },
      })
    }
  }

  async findAllDocumentSeries() {
    await this.ensureDocumentSeries()
    const rows = await DocumentSeries.findAll({ order: [['section', 'ASC'], ['moduleName', 'ASC']] })
    return rows.map((row) => this.serializeDocumentSeries(row))
  }

  async createDocumentSeries(data) {
    const def = DOCUMENT_SERIES_BY_KEY.get(data.moduleKey)
    if (!def) throw new ValidationError('Select a module that supports document exports')
    await this.ensureDocumentSeries()
    const existing = await DocumentSeries.findOne({ where: { moduleKey: data.moduleKey } })
    if (existing) throw new ValidationError('A document series already exists for this module')
    const row = await DocumentSeries.create({
      moduleKey: def.moduleKey,
      moduleName: def.moduleName,
      section: def.section,
      prefix: cleanPart(data.prefix) || null,
      number: cleanPart(data.number),
      suffix: cleanPart(data.suffix) || null,
    })
    return this.serializeDocumentSeries(row)
  }

  async updateDocumentSeries(moduleKey, data) {
    const def = DOCUMENT_SERIES_BY_KEY.get(moduleKey)
    if (!def) throw new NotFoundError('Document Series')
    await this.ensureDocumentSeries()
    const row = await DocumentSeries.findOne({ where: { moduleKey } })
    if (!row) throw new NotFoundError('Document Series')
    await row.update({
      prefix: data.prefix === undefined ? row.prefix : cleanPart(data.prefix) || null,
      number: data.number === undefined ? row.number : cleanPart(data.number),
      suffix: data.suffix === undefined ? row.suffix : cleanPart(data.suffix) || null,
    })
    return this.serializeDocumentSeries(row)
  }

  async resetDocumentSeries(moduleKey) {
    const def = DOCUMENT_SERIES_BY_KEY.get(moduleKey)
    if (!def) throw new NotFoundError('Document Series')
    await this.ensureDocumentSeries()
    const row = await DocumentSeries.findOne({ where: { moduleKey } })
    if (!row) throw new NotFoundError('Document Series')
    await row.update({ prefix: def.prefix || null, number: def.number, suffix: def.suffix || null })
    return this.serializeDocumentSeries(row)
  }

  async resolveDocumentSeries(moduleKey) {
    const def = DOCUMENT_SERIES_BY_KEY.get(moduleKey)
    if (!def) return null
    await this.ensureDocumentSeries()
    const row = await DocumentSeries.findOne({ where: { moduleKey } })
    if (!row) return { moduleKey, series: formatDocumentSeries(def) }
    return this.serializeDocumentSeries(row)
  }

  /* ─────────── COMPANY ─────────── */

  async getCompany() {
    const company = await Company.findOne()
    if (!company) {
      return await Company.create({})
    }
    return company
  }

  async updateCompany(data) {
    const company = await this.getCompany()
    await company.update(data)
    return company
  }

  // Public subset for unauthenticated surfaces (login page, favicon, tab title).
  async getBranding() {
    const company = await this.getCompany()
    return { name: company.name, logoUrl: company.logoUrl, logoUrlDark: company.logoUrlDark }
  }

  /* ─────────── SKILL MATRIX FIELDS ─────────── */

  async findAllSkillMatrixFields(query) {
    const { search, isActive, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await SkillMatrixField.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createSkillMatrixField(data) {
    const existing = await SkillMatrixField.findOne({ where: { name: data.name }, paranoid: false })
    if (existing) throw new ValidationError('A skill matrix field with this name already exists')
    return SkillMatrixField.create(data)
  }

  async findSkillMatrixFieldById(id) {
    const field = await SkillMatrixField.findByPk(id)
    if (!field) throw new NotFoundError('Skill Matrix Field')
    return field
  }

  async updateSkillMatrixField(id, data) {
    const field = await this.findSkillMatrixFieldById(id)
    if (data.name) {
      const existing = await SkillMatrixField.findOne({ where: { name: data.name, id: { [Op.ne]: id } }, paranoid: false })
      if (existing) throw new ValidationError('A skill matrix field with this name already exists')
    }
    await field.update(data)
    return field
  }

  async deleteSkillMatrixField(id) {
    const field = await this.findSkillMatrixFieldById(id)
    await field.destroy()
    return { id }
  }
}

module.exports = { SettingsService, settingsService: new SettingsService() }