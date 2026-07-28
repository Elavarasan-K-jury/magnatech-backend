const { Op } = require('sequelize')
const { Product, Part, BOM, EngineeringChangeNote, ProcessDetail, ProcessMachineMapping } = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

class EngineeringService {

  /* ─────────── PRODUCT ─────────── */

  async findAllProducts(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNo: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { drawingNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await Product.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['productNo', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProduct(data) {
    return Product.create(data)
  }

  async findProductById(id) {
    const product = await Product.findByPk(id)
    if (!product) throw new NotFoundError('Product')
    return product
  }

  async updateProduct(id, data) {
    const product = await this.findProductById(id)
    await product.update(data)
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
    const { rows, count } = await Part.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['partNo', 'ASC']] })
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

  /* ─────────── BOM ─────────── */

  async findAllBOMs(query) {
    const { search, productPartId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productPartNo: { [Op.iLike]: `%${search}%` } },
        { componentPartNo: { [Op.iLike]: `%${search}%` } },
        { componentPartName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productPartId) where.productPartId = { [Op.iLike]: `%${productPartId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await BOM.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['productPartNo', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createBOM(data) {
    return BOM.create(data)
  }

  async findBOMById(id) {
    const bom = await BOM.findByPk(id)
    if (!bom) throw new NotFoundError('BOM')
    return bom
  }

  async updateBOM(id, data) {
    const bom = await this.findBOMById(id)
    await bom.update(data)
    return bom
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
        { partNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await EngineeringChangeNote.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createEngineeringChangeNote(data) {
    return EngineeringChangeNote.create(data)
  }

  async findEngineeringChangeNoteById(id) {
    const ecn = await EngineeringChangeNote.findByPk(id)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    return ecn
  }

  async updateEngineeringChangeNote(id, data) {
    const ecn = await this.findEngineeringChangeNoteById(id)
    await ecn.update(data)
    return ecn
  }

  async deleteEngineeringChangeNote(id) {
    const ecn = await this.findEngineeringChangeNoteById(id)
    await ecn.destroy()
    return { id }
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
    const { rows, count } = await ProcessDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['productNumber', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProcessDetail(data) {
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
    const { rows, count } = await ProcessMachineMapping.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['productNumber', 'ASC']] })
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
}

module.exports = { EngineeringService, engineeringService: new EngineeringService() }
