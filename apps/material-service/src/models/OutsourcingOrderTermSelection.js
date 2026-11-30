const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class OutsourcingOrderTermSelection extends Model {}

OutsourcingOrderTermSelection.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingOrderId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_order_id' },
    termId: { type: DataTypes.UUID, allowNull: false, field: 'term_id' },
    isChecked: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_checked' },
  },
  {
    sequelize,
    tableName: 'outsourcing_order_term_selections',
    timestamps: true,
    updatedAt: false,
    indexes: [
      { name: 'outsourcing_term_selections_order', fields: ['outsourcing_order_id'] },
      { name: 'outsourcing_term_selections_term', fields: ['term_id'] },
    ],
  }
)

module.exports = OutsourcingOrderTermSelection
