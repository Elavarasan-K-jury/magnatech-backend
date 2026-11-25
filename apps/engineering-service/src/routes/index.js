const { Router } = require('express')
const { authenticate } = require('../middleware')
const healthRoutes = require('./health.routes')
const productRoutes = require('./product.routes')
const partRoutes = require('./part.routes')
const bomRoutes = require('./bom.routes')
const ecnRoutes = require('./ecn.routes')
const processDetailRoutes = require('./process-detail.routes')
const processMachineMappingRoutes = require('./process-machine-mapping.routes')
const projectRoutes = require('./projects.routes')
const subAssemblyRoutes = require('./sub-assembly.routes')
const { engineeringController } = require('../controllers')
const { Product, Part, BOM, EngineeringChangeNote, ProcessDetail, ProcessMachineMapping, ProjectProduct, SubAssembly, SubAssemblyMaterial } = require('../models')
const { Op } = require('sequelize')

const router = Router()
router.use('/health', healthRoutes)
router.use('/products', productRoutes)
router.use('/parts', partRoutes)
router.use('/boms', bomRoutes)
router.use('/ecns', ecnRoutes)
router.use('/process-details', processDetailRoutes)
router.use('/process-machine-mappings', processMachineMappingRoutes)
router.use('/projects', projectRoutes)
router.use('/sub-assemblies', subAssemblyRoutes)
router.get('/stats', authenticate, engineeringController.getStats)

const depMap = {
  product: [
    { model: 'BOM', desc: 'BOM Records', check: async (id) => { const p = await Product.findByPk(id); if (!p) return 0; return BOM.count({ where: { [Op.or]: [{ productPartId: id }, { productPartId: p.productNo }] }, paranoid: false }) } },
    { model: 'ProcessDetail', desc: 'Process Details', check: async (id) => { const p = await Product.findByPk(id); if (!p) return 0; return ProcessDetail.count({ where: { [Op.or]: [{ productId: id }, { productId: p.productNo }] }, paranoid: false }) } },
    { model: 'ProcessMachineMapping', desc: 'Process Machine Mappings', check: async (id) => { const p = await Product.findByPk(id); if (!p) return 0; return ProcessMachineMapping.count({ where: { [Op.or]: [{ productId: id }, { productId: p.productNo }] }, paranoid: false }) } },
    { model: 'ECN', desc: 'Engineering Change Notes', check: async (id) => { const p = await Product.findByPk(id); if (!p) return 0; return EngineeringChangeNote.count({ where: { [Op.or]: [{ productId: id }, { productId: p.productNo }] }, paranoid: false }) } },
    { model: 'ProjectProduct', desc: 'Project Assignments', check: async (id) => ProjectProduct.count({ where: { productId: id } }) },
    { model: 'SubAssembly', desc: 'Sub Assemblies', check: async (id) => SubAssembly.count({ where: { productId: id } }) },
  ],
  part: [
    { model: 'BOM (as component)', desc: 'BOM Records (as component)', check: async (id) => BOM.count({ where: { componentPartId: id }, paranoid: false }) },
    { model: 'SubAssemblyMaterial', desc: 'Sub Assy Raw Materials', check: async (id) => SubAssemblyMaterial.count({ where: { partId: id } }) },
  ],
  subassembly: [
    { model: 'BOM', desc: 'BOM Records', check: async (id) => BOM.count({ where: { subAssemblyId: id } }) },
  ],
  bom: [],
  ecn: [],
  processdetail: [],
  processmachinemapping: [],
}

router.get('/check-dependencies/:model/:id', authenticate, async (req, res) => {
  try {
    const { model, id } = req.params
    const checks = depMap[model.toLowerCase()]
    if (!checks) return res.json({ success: true, data: { dependencies: [] } })
    const results = await Promise.all(checks.map(async (d) => ({ model: d.model, description: d.desc, count: await d.check(id) })))
    res.json({ success: true, data: { dependencies: results } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router
