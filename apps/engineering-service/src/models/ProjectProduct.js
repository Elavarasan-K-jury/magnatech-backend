const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class ProjectProduct extends Model {}

ProjectProduct.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    projectId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'project_id',
      references: { model: 'projects', key: 'id' },
      onDelete: 'CASCADE',
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'product_id',
      references: { model: 'products', key: 'id' },
      onDelete: 'RESTRICT',
    },
  },
  {
    sequelize,
    tableName: 'project_products',
    paranoid: false,
    indexes: [
      { name: 'project_products_project_product', unique: true, fields: ['project_id', 'product_id'] },
      { name: 'project_products_product', fields: ['product_id'] },
      { name: 'project_products_plant', fields: ['plant_id'] },
    ],
  }
)

module.exports = ProjectProduct
