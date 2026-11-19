const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class UserPlantAssignment extends Model {}

UserPlantAssignment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    isPrimary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_primary' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    validFrom: { type: DataTypes.DATE, allowNull: false, field: 'valid_from' },
    validTo: { type: DataTypes.DATE, allowNull: true, field: 'valid_to' },
    transferGroupId: { type: DataTypes.UUID, allowNull: true, field: 'transfer_group_id' },
    reason: { type: DataTypes.TEXT, allowNull: true },
    assignedBy: { type: DataTypes.UUID, allowNull: true, field: 'assigned_by' },
  },
  {
    sequelize,
    tableName: 'user_plant_assignments',
    indexes: [
      { fields: ['user_id', 'valid_from'] },
      { fields: ['user_id', 'valid_to'] },
      { name: 'user_plant_assignments_user_status_valid_from', fields: ['user_id', 'status', 'valid_from'] },
      { fields: ['plant_id'] },
      { fields: ['transfer_group_id'] },
    ],
  }
)

module.exports = UserPlantAssignment
