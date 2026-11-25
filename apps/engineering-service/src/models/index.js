const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const Product = require('./Product')
const Part = require('./Part')
const BOM = require('./BOM')
const EngineeringChangeNote = require('./EngineeringChangeNote')
const EngineeringChangeAction = require('./EngineeringChangeAction')
const ProcessDetail = require('./ProcessDetail')
const ProcessMachineMapping = require('./ProcessMachineMapping')
const Project = require('./Project')
const ProjectProduct = require('./ProjectProduct')
const SubAssembly = require('./SubAssembly')
const SubAssemblyMaterial = require('./SubAssemblyMaterial')

registerPlantScopeHooks(sequelize)

Product.hasMany(SubAssembly, { foreignKey: 'productId', as: 'subAssemblies' })
SubAssembly.belongsTo(Product, { foreignKey: 'productId', as: 'product' })
SubAssembly.hasMany(SubAssemblyMaterial, { foreignKey: 'subAssemblyId', as: 'materials' })
SubAssemblyMaterial.belongsTo(SubAssembly, { foreignKey: 'subAssemblyId', as: 'subAssembly' })
SubAssemblyMaterial.belongsTo(Part, { foreignKey: 'partId', as: 'part' })
BOM.belongsTo(SubAssembly, { foreignKey: 'subAssemblyId', as: 'subAssembly' })

Project.hasMany(ProjectProduct, { foreignKey: 'projectId', as: 'assignments', onDelete: 'CASCADE' })
ProjectProduct.belongsTo(Project, { foreignKey: 'projectId', as: 'project' })
ProjectProduct.belongsTo(Product, { foreignKey: 'productId', as: 'product' })
Project.belongsToMany(Product, {
  through: ProjectProduct,
  foreignKey: 'projectId',
  otherKey: 'productId',
  as: 'products',
})
Product.belongsToMany(Project, {
  through: ProjectProduct,
  foreignKey: 'productId',
  otherKey: 'projectId',
  as: 'projects',
})

module.exports = {
  Product, Part, BOM, EngineeringChangeNote, EngineeringChangeAction,
  ProcessDetail, ProcessMachineMapping, Project, ProjectProduct,
  SubAssembly, SubAssemblyMaterial, sequelize,
}
module.exports.default = sequelize
