const Department = require('./Department')
const Role = require('./Role')
const Permission = require('./Permission')
const RolePermission = require('./RolePermission')
const User = require('./User')
const LoginLog = require('./LoginLog')
const ActivityLog = require('./ActivityLog')
const UserPermission = require('./UserPermission')
const StorageConfig = require('./StorageConfig')
const AuthSession = require('./AuthSession')
const Plant = require('./Plant')
const UserPlantAssignment = require('./UserPlantAssignment')
const sequelize = require('../config/database')

Department.hasMany(Role, { foreignKey: 'departmentId', as: 'roles' })
Role.belongsTo(Department, { foreignKey: 'departmentId', as: 'department' })

Department.hasMany(User, { foreignKey: 'departmentId', as: 'users' })
User.belongsTo(Department, { foreignKey: 'departmentId', as: 'department' })

Role.hasMany(User, { foreignKey: 'roleId', as: 'users' })
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' })

Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'roleId', otherKey: 'permissionId', as: 'permissions' })
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permissionId', otherKey: 'roleId', as: 'roles' })

RolePermission.belongsTo(Permission, { foreignKey: 'permissionId', as: 'permission' })
RolePermission.belongsTo(Role, { foreignKey: 'roleId', as: 'role' })

LoginLog.belongsTo(User, { foreignKey: 'userId', as: 'user' })
ActivityLog.belongsTo(User, { foreignKey: 'userId', as: 'user' })
AuthSession.belongsTo(User, { foreignKey: 'userId', as: 'user' })
User.hasMany(AuthSession, { foreignKey: 'userId', as: 'sessions' })

Plant.hasMany(UserPlantAssignment, { foreignKey: 'plantId', as: 'userAssignments' })
UserPlantAssignment.belongsTo(Plant, { foreignKey: 'plantId', as: 'plant' })
User.hasMany(UserPlantAssignment, { foreignKey: 'userId', as: 'plantAssignments' })
UserPlantAssignment.belongsTo(User, { foreignKey: 'userId', as: 'user' })

User.belongsToMany(Permission, { through: UserPermission, foreignKey: 'userId', otherKey: 'permissionId', as: 'userPermissions' })
Permission.belongsToMany(User, { through: UserPermission, foreignKey: 'permissionId', otherKey: 'userId', as: 'users' })
UserPermission.belongsTo(Permission, { foreignKey: 'permissionId', as: 'permission' })
UserPermission.belongsTo(User, { foreignKey: 'userId', as: 'user' })

Permission.belongsTo(Permission, { foreignKey: 'parentId', as: 'parent' })
Permission.hasMany(Permission, { foreignKey: 'parentId', as: 'children' })

module.exports = { Department, Role, Permission, RolePermission, User, LoginLog, ActivityLog, UserPermission, StorageConfig, AuthSession, Plant, UserPlantAssignment, sequelize }
module.exports.default = sequelize
