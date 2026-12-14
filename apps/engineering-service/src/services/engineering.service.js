const { Op } = require('sequelize')
const {
  sequelize, Product, Part, BOM, EngineeringChangeNote, EngineeringChangeAction,
  ProcessDetail, ProcessMachineMapping, Project, ProjectProduct,
  SubAssembly, SubAssemblyMaterial,
} = require('../models')
const { AppError, NotFoundError, emitEvent, callInternalApi, notifyInApp } = require('@aerospace/shared-utils')

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4001'

const isAdminUser = (user) =>
  user?.roleSlug === 'system-admin' ||
  (user?.permissions || []).includes('SYSTEM_ADMIN') ||
  (user?.permissions || []).includes('ALL_ACCESS')

class EngineeringService {

  /* ─────────── PRODUCT ─────────── */

  async findAllProducts(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNo: { [Op.iLike]: `%${search}%` } },
        { internalPn: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { drawingNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await Product.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProduct(data) {
    const product = await Product.create(data)
    await Product.update(
      { approvalStatus: 'Closed', status: 'Inactive' },
      { where: { productNo: product.productNo, id: { [Op.ne]: product.id }, status: { [Op.ne]: 'Inactive' } } }
    )
    emitEvent('product.created', { productId: product.id, productNo: product.productNo, name: product.name, revision: product.revision })
    notifyInApp({
      eventKey: 'product_revision_created',
      title: 'New product revision created',
      body: `${product.productNo} Rev ${product.revision || '-'}`,
      link: '/dashboard/engineering/product-detail',
      data: { productId: product.id, productNo: product.productNo, revision: product.revision },
      target: { role: 'qa-inspector' },
    })
    return product
  }

  async findProductById(id) {
    const product = await Product.findByPk(id)
    if (!product) throw new NotFoundError('Product')
    return product
  }

  async updateProduct(id, data) {
    const product = await this.findProductById(id)
    if (product.approvalStatus === 'Closed' && (data.status === 'Active' || data.approvalStatus === 'Approved')) {
      throw new AppError(400, 'A Closed revision cannot be re-activated. Create a new revision instead.')
    }
    await product.update(data)
    const nowActive = product.status === 'Active'
    if (data.approvalStatus === 'Approved' || nowActive) {
      await Product.update(
        { status: 'Inactive' },
        { where: { productNo: product.productNo, id: { [Op.ne]: id }, status: 'Active' } }
      )
      await product.update({ status: 'Active' })
    }
    return product
  }

  async activateProductRevision(id) {
    const product = await this.findProductById(id)
    if (product.status === 'Active') {
      throw new AppError(400, 'This revision is already active')
    }
    await sequelize.transaction(async (t) => {
      await Product.update(
        { status: 'Inactive', approvalStatus: 'Closed' },
        { where: { productNo: product.productNo, id: { [Op.ne]: id }, status: 'Active' }, transaction: t }
      )
      await product.update(
        { status: 'Active', approvalStatus: product.approvalStatus === 'Closed' ? 'Approved' : product.approvalStatus },
        { transaction: t }
      )
    })
    notifyInApp({
      eventKey: 'product_revision_activated',
      title: 'Product revision activated',
      body: `${product.productNo} Rev ${product.revision || '-'}`,
      link: '/dashboard/engineering/product-detail',
      data: { productId: product.id, productNo: product.productNo, revision: product.revision },
      target: { role: 'qa-inspector' },
    })
    return product
  }

  async deleteProduct(id) {
    const product = await this.findProductById(id)
    await product.destroy()
    return { id }
  }

  /* ─────────── PART ─────────── */

  async findAllParts(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { partNo: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { drawingNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await Part.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createPart(data) {
    return Part.create(data)
  }

  async findPartById(id) {
    const part = await Part.findByPk(id)
    if (!part) throw new NotFoundError('Part')
    return part
  }

  async updatePart(id, data) {
    const part = await this.findPartById(id)
    await part.update(data)
    return part
  }

  async deletePart(id) {
    const part = await this.findPartById(id)
    await part.destroy()
    return { id }
  }

  /* ─────────── SUB ASSEMBLY ─────────── */

  async _validateSubAssemblyUniqueness({ code, name, productId, revision = null, excludeId = null }) {
    const exclude = excludeId ? { id: { [Op.ne]: excludeId } } : {}
    const revisionWhere = revision === null ? { [Op.is]: null } : String(revision).trim()
    const productWhere = productId ? { productId } : {}
    if (code !== undefined && code !== null && productId) {
      const codeHit = await SubAssembly.findOne({
        where: { ...productWhere, code: { [Op.iLike]: String(code).trim() }, revision: revisionWhere, ...exclude },
        attributes: ['id'],
      })
      if (codeHit) throw new AppError(400, `Sub Assy code "${code}" already exists for this product and revision`)
    }
    if (name !== undefined && name !== null && productId) {
      const nameHit = await SubAssembly.findOne({
        where: { ...productWhere, name: { [Op.iLike]: String(name).trim() }, revision: revisionWhere, ...exclude },
        attributes: ['id'],
      })
      if (nameHit) throw new AppError(400, `Sub Assy name "${name}" already exists for this product and revision`)
    }
  }

  async _prepareSubAssemblyMaterials(materials) {
    const rows = Array.isArray(materials) ? materials : []
    if (rows.length === 0) throw new AppError(400, 'Add at least one raw material')

    const partIds = rows.map((m) => String(m.partId || '').trim())
    if (partIds.some((id) => !id)) throw new AppError(400, 'Select a raw material for every row')

    const uniqueIds = [...new Set(partIds)]
    if (uniqueIds.length !== partIds.length) {
      throw new AppError(400, 'The same raw material cannot be added twice to one Sub Assy')
    }

    const parts = await Part.findAll({
      where: { id: { [Op.in]: uniqueIds } },
      attributes: ['id', 'partNo', 'name', 'unit'],
    })
    if (parts.length !== uniqueIds.length) {
      throw new AppError(400, 'One or more selected raw materials are invalid for the active plant')
    }
    const byId = new Map(parts.map((p) => [String(p.id), p]))

    return rows.map((m, index) => {
      const part = byId.get(String(m.partId))
      const quantityRequired = Number(m.quantityRequired)
      if (!Number.isFinite(quantityRequired) || quantityRequired <= 0) {
        throw new AppError(400, `Quantity must be greater than 0 for ${part.partNo}`)
      }
      const unit = String(m.unit || part.unit || '').trim()
      if (!unit) throw new AppError(400, `Unit is required for ${part.partNo}`)
      if (part.unit && unit !== part.unit) {
        throw new AppError(400, `Unit ${unit} does not match the part unit ${part.unit} for ${part.partNo}`)
      }
      return {
        partId: part.id,
        partNo: part.partNo,
        partName: part.name,
        quantityRequired,
        unit: part.unit || unit,
        sequenceNo: Number.isInteger(Number(m.sequenceNo)) ? Number(m.sequenceNo) : index,
      }
    })
  }

  async _attachMaterialPartDetails(materials) {
    if (!materials.length) return materials
    const partIds = [...new Set(materials.map((material) => String(material.partId)))].filter(Boolean)
    const parts = partIds.length
      ? await Part.findAll({
          where: { id: { [Op.in]: partIds } },
          attributes: ['id', 'revision', 'make', 'manufacturingNo'],
        })
      : []
    const byId = new Map(parts.map((part) => [String(part.id), part]))
    return materials.map((material) => {
      const json = material.toJSON ? material.toJSON() : material
      const part = byId.get(String(json.partId))
      return {
        ...json,
        revision: part?.revision ?? null,
        make: part?.make ?? null,
        manufacturingNo: part?.manufacturingNo ?? null,
      }
    })
  }

  async findAllSubAssemblies(query) {
    const { search, productId, page = 1, limit = 50, includeInactive } = query
    const where = {}
    if (!(includeInactive === true || includeInactive === 'true')) where.status = 'Active'
    if (productId) where.productId = productId
    if (search) {
      const q = String(search).trim()
      const products = await Product.findAll({
        where: {
          [Op.or]: [
            { productNo: { [Op.iLike]: `%${q}%` } },
            { name: { [Op.iLike]: `%${q}%` } },
          ],
        },
        attributes: ['id'],
      })
      where[Op.or] = [
        { code: { [Op.iLike]: `%${q}%` } },
        { name: { [Op.iLike]: `%${q}%` } },
        ...(products.length ? [{ productId: { [Op.in]: products.map((p) => p.id) } }] : []),
      ]
    }

    const offset = (Math.max(1, parseInt(page) || 1) - 1) * (parseInt(limit) || 50)
    const { rows, count } = await SubAssembly.findAndCountAll({
      where,
      include: [{
        model: Product,
        as: 'product',
        attributes: ['id', 'productNo', 'name', 'revision', 'drawingNo', 'drawingRevision', 'approvalStatus', 'status'],
      }],
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      offset,
      limit: parseInt(limit) || 50,
    })

    const ids = rows.map((r) => r.id)
    const materials = ids.length
      ? await this._attachMaterialPartDetails(await SubAssemblyMaterial.findAll({
          where: { subAssemblyId: { [Op.in]: ids } },
          order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']],
        }))
      : []
    const bySub = new Map()
    for (const material of materials) {
      const key = String(material.subAssemblyId)
      if (!bySub.has(key)) bySub.set(key, [])
      bySub.get(key).push(material)
    }

    return {
      data: rows.map((row) => ({
        ...row.toJSON(),
        materials: bySub.get(String(row.id)) || [],
      })),
      total: count,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 50,
    }
  }

  async getSubAssemblyOptions(query) {
    const where = {}
    if (!(query.includeInactive === true || query.includeInactive === 'true')) where.status = 'Active'
    if (query.productId) where.productId = query.productId
    return SubAssembly.findAll({
      where,
      attributes: ['id', 'code', 'name', 'productId', 'revision', 'status'],
      order: [['code', 'ASC'], ['name', 'ASC']],
    })
  }

  async findSubAssemblyById(id) {
    const subAssembly = await SubAssembly.findByPk(id, {
      include: [{
        model: Product,
        as: 'product',
        attributes: ['id', 'productNo', 'name', 'revision', 'drawingNo', 'drawingRevision', 'approvalStatus', 'status'],
      }],
    })
    if (!subAssembly) throw new NotFoundError('Sub Assy')

    const materials = await SubAssemblyMaterial.findAll({
      where: { subAssemblyId: id },
      order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']],
    })

    return {
      ...subAssembly.toJSON(),
      materials: await this._attachMaterialPartDetails(materials),
    }
  }

  async createSubAssembly(data) {
    const code = String(data.code || '').trim()
    const name = String(data.name || '').trim()
    const revision = data.revision !== undefined && data.revision !== null ? String(data.revision).trim() : null
    if (!code) throw new AppError(400, 'Sub Assy code is required')
    if (!name) throw new AppError(400, 'Sub Assy name is required')

    const product = await Product.findByPk(data.productId)
    if (!product) throw new AppError(400, 'Selected product is invalid for the active plant')

    await this._validateSubAssemblyUniqueness({ code, name, productId: product.id, revision: revision || null })
    const materials = await this._prepareSubAssemblyMaterials(data.materials)

    const created = await sequelize.transaction(async (transaction) => {
      const subAssembly = await SubAssembly.create({
        productId: product.id,
        code,
        name,
        revision: revision || null,
        status: 'Active',
      }, { transaction })
      await SubAssembly.update(
        { status: 'Inactive' },
        { where: { productId: product.id, code, id: { [Op.ne]: subAssembly.id } }, transaction }
      )
      await SubAssemblyMaterial.bulkCreate(
        materials.map((m) => ({ ...m, subAssemblyId: subAssembly.id })),
        { transaction }
      )
      return subAssembly
    })

    emitEvent('sub_assembly.created', {
      subAssemblyId: created.id,
      code: created.code,
      name: created.name,
      productNo: product.productNo,
    })
    return this.findSubAssemblyById(created.id)
  }

  async updateSubAssembly(id, data) {
    const subAssembly = await SubAssembly.findByPk(id)
    if (!subAssembly) throw new NotFoundError('Sub Assy')

    if (data.productId !== undefined && data.productId !== null && String(data.productId) !== String(subAssembly.productId)) {
      throw new AppError(400, 'Product cannot be changed after a Sub Assy is created')
    }

    const code = data.code !== undefined && data.code !== null ? String(data.code).trim() : undefined
    const name = data.name !== undefined && data.name !== null ? String(data.name).trim() : undefined
    const revision = data.revision !== undefined && data.revision !== null ? String(data.revision).trim() : undefined
    if (code !== undefined && !code) throw new AppError(400, 'Sub Assy code is required')
    if (name !== undefined && !name) throw new AppError(400, 'Sub Assy name is required')

    const effectiveRevision = revision !== undefined ? (revision || null) : (subAssembly.revision || null)
    await this._validateSubAssemblyUniqueness({
      code,
      name,
      productId: subAssembly.productId,
      revision: effectiveRevision,
      excludeId: subAssembly.id,
    })

    const materials = Array.isArray(data.materials)
      ? await this._prepareSubAssemblyMaterials(data.materials)
      : null

    await sequelize.transaction(async (transaction) => {
      const changes = {}
      if (code !== undefined) changes.code = code
      if (name !== undefined) changes.name = name
      if (revision !== undefined) changes.revision = revision || null
      if (Object.keys(changes).length > 0) await subAssembly.update(changes, { transaction })

      if (materials) {
        await SubAssemblyMaterial.destroy({
          where: { subAssemblyId: subAssembly.id },
          transaction,
        })
        await SubAssemblyMaterial.bulkCreate(
          materials.map((m) => ({ ...m, subAssemblyId: subAssembly.id })),
          { transaction }
        )
      }

      if (code !== undefined || name !== undefined) {
        await BOM.update(
          {
            ...(code !== undefined ? { subAssemblyCode: code } : {}),
            ...(name !== undefined ? { subAssemblyName: name } : {}),
          },
          { where: { subAssemblyId: subAssembly.id }, transaction }
        )
      }
    })

    emitEvent('sub_assembly.updated', { subAssemblyId: subAssembly.id, code: subAssembly.code, name: subAssembly.name })
    return this.findSubAssemblyById(subAssembly.id)
  }

  async activateSubAssemblyRevision(id) {
    const subAssembly = await SubAssembly.findByPk(id)
    if (!subAssembly) throw new NotFoundError('Sub Assy')
    if (subAssembly.status === 'Active') throw new AppError(400, 'This revision is already active')

    await sequelize.transaction(async (transaction) => {
      await SubAssembly.update(
        { status: 'Inactive' },
        { where: { productId: subAssembly.productId, code: subAssembly.code }, transaction }
      )
      await SubAssembly.update(
        { status: 'Active' },
        { where: { id: subAssembly.id }, transaction }
      )
    })

    emitEvent('sub_assembly.revision_activated', { subAssemblyId: subAssembly.id, code: subAssembly.code, revision: subAssembly.revision })
    return this.findSubAssemblyById(subAssembly.id)
  }

  async deleteSubAssembly(id) {
    const subAssembly = await SubAssembly.findByPk(id)
    if (!subAssembly) throw new NotFoundError('Sub Assy')

    const bomCount = await BOM.count({ where: { subAssemblyId: id } })
    if (bomCount > 0) {
      throw new AppError(409, `Cannot delete Sub Assy "${subAssembly.code} - ${subAssembly.name}" because it is used in ${bomCount} BOM line${bomCount === 1 ? '' : 's'}`)
    }

    await sequelize.transaction(async (transaction) => {
      await SubAssemblyMaterial.destroy({ where: { subAssemblyId: id }, transaction })
      await subAssembly.destroy({ transaction })
    })
    emitEvent('sub_assembly.deleted', { subAssemblyId: id, code: subAssembly.code })
    return { id }
  }

  /* ─────────── BOM ─────────── */

  async findAllBOMs(query) {
    const { search, productPartId, productPartNo, page = 1, limit = 50, includeInactive } = query
    const where = {}
    if (!(includeInactive === true || includeInactive === 'true')) where.status = 'Active'
    if (search) {
      where[Op.or] = [
        { productPartNo: { [Op.iLike]: `%${search}%` } },
        { componentPartNo: { [Op.iLike]: `%${search}%` } },
        { componentPartName: { [Op.iLike]: `%${search}%` } },
        { subAssemblyCode: { [Op.iLike]: `%${search}%` } },
        { subAssemblyName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productPartId) where.productPartId = { [Op.iLike]: `%${productPartId}%` }
    if (productPartNo) {
      const normalized = String(productPartNo).trim()
      const basePartNo = normalized.split(' - ')[0].trim()
      where[Op.and] = [{
        [Op.or]: [
          { productPartNo: { [Op.iLike]: normalized } },
          ...(basePartNo ? [
            { productPartNo: { [Op.iLike]: basePartNo } },
            { productPartNo: { [Op.iLike]: `${basePartNo} - %` } },
          ] : []),
        ],
      }]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await BOM.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async _prepareBOMSubAssembly(data, productPartId, existing = null) {
    if (!Object.prototype.hasOwnProperty.call(data, 'subAssemblyId')) return data
    if (!data.subAssemblyId) {
      return {
        ...data,
        subAssemblyId: null,
        subAssemblyCode: null,
        subAssemblyName: null,
        subAssemblyQty: null,
      }
    }

    const subAssembly = await SubAssembly.findByPk(data.subAssemblyId)
    if (!subAssembly) throw new AppError(400, 'Selected Sub Assy is invalid for the active plant')
    if (productPartId && String(subAssembly.productId) !== String(productPartId)) {
      throw new AppError(400, 'Selected Sub Assy does not belong to the selected product')
    }
    const unchanged = existing && String(existing.subAssemblyId) === String(subAssembly.id)
    if (subAssembly.status === 'Inactive' && !unchanged) {
      throw new AppError(400, 'Selected Sub Assy revision is inactive')
    }
    return {
      ...data,
      subAssemblyCode: subAssembly.code,
      subAssemblyName: subAssembly.name,
      subAssemblyQty: data.subAssemblyQty != null ? data.subAssemblyQty : 1,
    }
  }

  async _validateBOMComponentUnit(data, existing = null) {
    const componentPartId = data.componentPartId !== undefined ? data.componentPartId : existing?.componentPartId
    if (!componentPartId) return data
    const componentPartNo = data.componentPartNo !== undefined ? data.componentPartNo : existing?.componentPartNo
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(componentPartId))
    const part = await Part.findOne({
      where: isUuid
        ? { [Op.or]: [{ id: String(componentPartId) }, { partNo: String(componentPartNo || '') }] }
        : { partNo: String(componentPartNo || componentPartId) },
      attributes: ['id', 'partNo', 'unit'],
    })
    if (!part) return data
    const requestedUnit = data.unit !== undefined ? String(data.unit || '').trim() : null
    if (requestedUnit && requestedUnit !== part.unit) {
      throw new AppError(400, `Unit ${requestedUnit} does not match the part unit ${part.unit} for ${part.partNo}`)
    }
    if (data.unit !== undefined || existing === null) {
      return { ...data, unit: part.unit }
    }
    return data
  }

  async createBOM(data) {
    const unitChecked = await this._validateBOMComponentUnit(data)
    const prepared = await this._prepareBOMSubAssembly(unitChecked, data.productPartId)
    return sequelize.transaction(async (transaction) => {
      const productPartNo = prepared.productPartNo != null ? String(prepared.productPartNo).trim() : null
      const revision = prepared.revision ?? null
      const sameRevision = productPartNo
        ? await BOM.findOne({
            where: { productPartNo, revision },
            attributes: ['id', 'status'],
            transaction,
          })
        : null
      const status = sameRevision?.status === 'Inactive' ? 'Inactive' : 'Active'
      const bom = await BOM.create({ ...prepared, status }, { transaction })

      if (status === 'Active' && productPartNo) {
        const revisionRows = await BOM.findAll({
          where: { productPartNo, revision },
          attributes: ['id'],
          transaction,
        })
        const keepIds = revisionRows.map((row) => row.id)
        await BOM.update(
          { status: 'Inactive' },
          { where: { productPartNo, id: { [Op.notIn]: keepIds } }, transaction }
        )
      }

      return bom
    })
  }

  async findBOMById(id) {
    const bom = await BOM.findByPk(id)
    if (!bom) throw new NotFoundError('BOM')
    return bom
  }

  async updateBOM(id, data) {
    const bom = await this.findBOMById(id)
    const unitChecked = await this._validateBOMComponentUnit(data, bom)
    const nextProductPartId = data.productPartId !== undefined ? data.productPartId : bom.productPartId
    const prepared = await this._prepareBOMSubAssembly(unitChecked, nextProductPartId, bom)
    const { status, ...updates } = prepared
    await bom.update(updates)
    return bom
  }

  async activateBOMRevision(id) {
    const bom = await this.findBOMById(id)
    if (bom.status === 'Active') throw new AppError(400, 'This revision is already active')
    if (!bom.productPartNo) throw new AppError(400, 'BOM revision cannot be activated without a product number')

    await sequelize.transaction(async (transaction) => {
      await BOM.update(
        { status: 'Inactive' },
        { where: { productPartNo: bom.productPartNo }, transaction }
      )
      await BOM.update(
        { status: 'Active' },
        { where: { productPartNo: bom.productPartNo, revision: bom.revision ?? null }, transaction }
      )
    })

    emitEvent('bom.revision_activated', { bomId: bom.id, productPartNo: bom.productPartNo, revision: bom.revision })
    return this.findBOMById(id)
  }

  async deleteBOM(id) {
    const bom = await this.findBOMById(id)
    await bom.destroy()
    return { id }
  }

  /* ─────────── ENGINEERING CHANGE NOTE ─────────── */

  async findAllEngineeringChangeNotes(query) {
    const { search, productId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { ecnNo: { [Op.iLike]: `%${search}%` } },
        { productNo: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { ecnDetails: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await EngineeringChangeNote.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    const ecnIds = rows.map((r) => r.id)
    const actions = ecnIds.length
      ? await EngineeringChangeAction.findAll({ where: { ecnId: { [Op.in]: ecnIds } }, order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']] })
      : []
    const byEcn = actions.reduce((acc, a) => {
      ;(acc[a.ecnId] = acc[a.ecnId] || []).push(a)
      return acc
    }, {})
    const data = rows.map((r) => {
      const item = r.toJSON()
      item.actions = byEcn[r.id] || []
      return item
    })
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createEngineeringChangeNote(data) {
    const { actions, ...ecnData } = data
    const ecn = await EngineeringChangeNote.create(ecnData)
    if (actions && actions.length > 0) {
      await EngineeringChangeAction.bulkCreate(actions.map((a, i) => ({ ...a, ecnId: ecn.id, sequenceNo: i })))
      this._notifyActionAssignees(ecn, actions)
    }
    const result = await this.findEngineeringChangeNoteById(ecn.id)
    emitEvent('ecn.created', { ecnId: ecn.id, ecnNumber: ecn.ecnNumber, title: ecn.title, productNo: ecn.productNo })
    return result
  }

  _notifyActionAssignees(ecn, actions) {
    const assigneeIds = [...new Set((actions || []).map((a) => a.employeeId).filter(Boolean))]
    if (!assigneeIds.length) return
    notifyInApp({
      eventKey: 'ecn_action_assigned',
      title: 'ECN action assigned to you',
      body: `ECN ${ecn.ecnNo} — you have been assigned action(s)`,
      link: '/dashboard/engineering/engineering-change-note-review',
      data: { ecnId: ecn.id, ecnNo: ecn.ecnNo },
      target: { userIds: assigneeIds },
    })
  }

  async findEngineeringChangeNoteById(id) {
    const ecn = await EngineeringChangeNote.findByPk(id)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    const item = ecn.toJSON()
    item.actions = await EngineeringChangeAction.findAll({ where: { ecnId: id }, order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']] })
    return item
  }

  async updateEngineeringChangeNote(id, data) {
    const existing = await this.findEngineeringChangeNoteById(id)
    if (existing.approvalStatus === 'Approved' && data.actions) {
      throw new AppError(403, 'Approved ECN actions cannot be edited')
    }
    const { actions, ...ecnData } = data
    delete ecnData.approvalStatus
    await EngineeringChangeNote.update(ecnData, { where: { id } })
    if (actions) {
      await EngineeringChangeAction.destroy({ where: { ecnId: id } })
      if (actions.length > 0) {
        await EngineeringChangeAction.bulkCreate(actions.map((a, i) => ({ ...a, ecnId: id, sequenceNo: i })))
        this._notifyActionAssignees({ id, ecnNo: existing.ecnNo }, actions)
      }
    }
    return this.findEngineeringChangeNoteById(id)
  }

  async deleteEngineeringChangeNote(id) {
    await this.findEngineeringChangeNoteById(id)
    await EngineeringChangeAction.destroy({ where: { ecnId: id } })
    await EngineeringChangeNote.destroy({ where: { id } })
    return { id }
  }

  async approveEngineeringChangeNote(id, user) {
    const ecn = await EngineeringChangeNote.findByPk(id)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    if (ecn.approvalStatus === 'Approved') {
      throw new AppError(400, 'ECN is already approved')
    }
    const actions = await EngineeringChangeAction.findAll({ where: { ecnId: id } })
    const pending = actions.filter((a) => a.status !== 'Completed')
    if (pending.length > 0) {
      throw new AppError(409, `All ${actions.length} actions must be completed before the ECN can be approved (${pending.length} pending)`)
    }
    const approvedBy = user?.email || user?.id || null
    await ecn.update({
      approvalStatus: 'Approved',
      approvedBy,
      approvedAt: new Date(),
    })
    const result = await this.findEngineeringChangeNoteById(id)
    emitEvent('ecn.approved', { ecnId: ecn.id, ecnNumber: ecn.ecnNumber, title: ecn.title, approvedBy })
    return result
  }

  async updateEngineeringChangeActionStatus(ecnId, actionId, status, user) {
    const ecn = await EngineeringChangeNote.findByPk(ecnId)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    const action = await EngineeringChangeAction.findOne({ where: { id: actionId, ecnId } })
    if (!action) throw new NotFoundError('Engineering Change Action')
    const admin = isAdminUser(user)
    if (action.employeeId !== user?.id && !admin) {
      throw new AppError(403, 'Only the assigned employee can take this action')
    }
    if (status === 'Completed' && !admin) {
      const allActions = await EngineeringChangeAction.findAll({ where: { ecnId }, order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']] })
      const index = allActions.findIndex((a) => a.id === actionId)
      const pendingBefore = allActions.slice(0, index).some((a) => a.status !== 'Completed')
      if (pendingBefore) {
        throw new AppError(409, 'Previous actions must be completed before this action can be completed')
      }
    }
    let completedBy = null
    if (status === 'Completed') completedBy = await this._resolveCompleterName(user, action)
    await action.update({
      status,
      completedAt: status === 'Completed' ? new Date() : null,
      completedBy,
    })
    return this.findEngineeringChangeNoteById(ecnId)
  }

  async _resolveCompleterName(user, action) {
    if (!user) return action.employeeName || null
    if (user.id === action.employeeId && action.employeeName) return action.employeeName
    try {
      const result = await callInternalApi(`${AUTH_SERVICE_URL}/internal/users/${user.id}`)
      if (result?.data?.name) return result.data.name
    } catch (err) { /* fall back below */ }
    return user.email || action.employeeName || null
  }

  /* ─────────── PROCESS DETAIL ─────────── */

  async findAllProcessDetails(query) {
    const { search, productId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNumber: { [Op.iLike]: `%${search}%` } },
        { operationDetail: { [Op.iLike]: `%${search}%` } },
        { programNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await ProcessDetail.findAndCountAll({
      where, offset, limit: parseInt(limit),
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProcessDetail(data) {
    if (data.sequenceNo == null) {
      const maxSeq = await ProcessDetail.max('sequenceNo', { where: { productId: data.productId } })
      data.sequenceNo = (Number(maxSeq) || 0) + 1
    }
    return ProcessDetail.create(data)
  }

  async findProcessDetailById(id) {
    const processDetail = await ProcessDetail.findByPk(id)
    if (!processDetail) throw new NotFoundError('Process Detail')
    return processDetail
  }

  async updateProcessDetail(id, data) {
    const processDetail = await this.findProcessDetailById(id)
    await processDetail.update(data)
    return processDetail
  }

  async deleteProcessDetail(id) {
    const processDetail = await this.findProcessDetailById(id)
    await processDetail.destroy()
    return { id }
  }

  /* ─────────── PROCESS MACHINE MAPPING ─────────── */

  async findAllProcessMachineMappings(query) {
    const { search, productId, machineName, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNumber: { [Op.iLike]: `%${search}%` } },
        { operationDetail: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    if (machineName) where.machineName = { [Op.iLike]: `%${machineName}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await ProcessMachineMapping.findAndCountAll({
      where, offset, limit: parseInt(limit),
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProcessMachineMapping(data) {
    return ProcessMachineMapping.create(data)
  }

  async findProcessMachineMappingById(id) {
    const mapping = await ProcessMachineMapping.findByPk(id)
    if (!mapping) throw new NotFoundError('Process Machine Mapping')
    return mapping
  }

  async updateProcessMachineMapping(id, data) {
    const mapping = await this.findProcessMachineMappingById(id)
    await mapping.update(data)
    return mapping
  }

  async deleteProcessMachineMapping(id) {
    const mapping = await this.findProcessMachineMappingById(id)
    await mapping.destroy()
    return { id }
  }

  /* ─────────── PROJECT ─────────── */

  async findAllProjects(query) {
    const { search } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    return Project.findAll({
      where,
      include: [{
        model: Product,
        as: 'products',
        attributes: [
          'id', 'productNo', 'internalPn', 'name', 'revision', 'drawingNo', 'drawingRevision',
          'processSheet', 'processSheetRevision', 'approvalStatus', 'status',
        ],
        through: { attributes: [] },
      }],
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    })
  }

  async findProjectById(id) {
    const project = await Project.findByPk(id, {
      include: [{
        model: Product,
        as: 'products',
        attributes: [
          'id', 'productNo', 'internalPn', 'name', 'revision', 'drawingNo', 'drawingRevision',
          'processSheet', 'processSheetRevision', 'approvalStatus', 'status',
        ],
        through: { attributes: [] },
      }],
    })
    if (!project) throw new NotFoundError('Project')
    return project
  }

  async validateProjectProducts(productIds) {
    const uniqueIds = [...new Set(productIds)]
    if (uniqueIds.length === 0) throw new AppError(400, 'Select at least one product')
    const products = await Product.findAll({
      where: { id: { [Op.in]: uniqueIds } },
      attributes: ['id'],
    })
    if (products.length !== uniqueIds.length) {
      throw new AppError(400, 'One or more selected products are invalid for the active plant')
    }
    return uniqueIds
  }

  async createProject(data) {
    const productIds = await this.validateProjectProducts(data.productIds)
    const project = await sequelize.transaction(async (transaction) => {
      const created = await Project.create({
        name: data.name,
        customerId: data.customerId,
        customerName: data.customerName,
      }, { transaction })
      await ProjectProduct.bulkCreate(
        productIds.map((productId) => ({ projectId: created.id, productId })),
        { transaction }
      )
      return created
    })
    return this.findProjectById(project.id)
  }

  async updateProject(id, data) {
    const project = await Project.findByPk(id)
    if (!project) throw new NotFoundError('Project')

    const productIds = Array.isArray(data.productIds)
      ? await this.validateProjectProducts(data.productIds)
      : null

    await sequelize.transaction(async (transaction) => {
      const changes = {}
      if (data.name !== undefined) changes.name = data.name
      if (data.customerId !== undefined) changes.customerId = data.customerId
      if (data.customerName !== undefined) changes.customerName = data.customerName
      if (Object.keys(changes).length > 0) await project.update(changes, { transaction })

      if (productIds) {
        await ProjectProduct.destroy({ where: { projectId: id }, transaction, force: true })
        await ProjectProduct.bulkCreate(
          productIds.map((productId) => ({ projectId: id, productId })),
          { transaction }
        )
      }
    })

    return this.findProjectById(id)
  }

  async deleteProject(id) {
    const project = await Project.findByPk(id)
    if (!project) throw new NotFoundError('Project')
    await sequelize.transaction(async (transaction) => {
      await ProjectProduct.destroy({ where: { projectId: id }, transaction, force: true })
      await project.destroy({ transaction })
    })
    return { id }
  }

  async getStats(query) {
    const { from, to } = query
    const dateWhere = {}
    if (from || to) {
      dateWhere.createdAt = {}
      if (from) dateWhere.createdAt[Op.gte] = new Date(from)
      if (to) dateWhere.createdAt[Op.lte] = new Date(new Date(to).getTime() + 24 * 60 * 60 * 1000 - 1)
    }

    const monthGroup = (field) => [
      [sequelize.fn('date_trunc', 'month', sequelize.col(field)), 'month'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ]

    const [productCount, partCount, bomCount, bomQtyRows, ecnCount, ecnMonth, processCount, mappingCount] = await Promise.all([
      Product.count({ where: dateWhere }),
      Part.count({ where: dateWhere }),
      BOM.count({ where: { ...dateWhere, status: 'Active' } }),
      BOM.findAll({ where: { ...dateWhere, status: 'Active' }, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('quantity_required'), 0)), 'quantity']], raw: true }),
      EngineeringChangeNote.count({ where: dateWhere }),
      EngineeringChangeNote.findAll({ attributes: monthGroup('date'), where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
      ProcessDetail.count({ where: dateWhere }),
      ProcessMachineMapping.count({ where: dateWhere }),
    ])

    return {
      products: { total: productCount },
      parts: { total: partCount },
      boms: { total: bomCount, totalComponentQuantity: Number(bomQtyRows[0]?.quantity) || 0 },
      engineeringChangeNotes: { total: ecnCount, byMonth: ecnMonth },
      processDetails: { total: processCount },
      processMachineMappings: { total: mappingCount },
    }
  }
}

module.exports = { EngineeringService, engineeringService: new EngineeringService() }
