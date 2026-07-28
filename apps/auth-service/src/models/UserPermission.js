const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class UserPermission extends Model {}

UserPermission.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    permissionId: { type: DataTypes.UUID, allowNull: false, field: 'permission_id' },
    canCreate: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'can_create' },
    canView: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'can_view' },
    canEdit: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'can_edit' },
    canDelete: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'can_delete' },
  },
  { sequelize, tableName: 'user_permissions', timestamps: true, updatedAt: false }
)

module.exports = UserPermission
