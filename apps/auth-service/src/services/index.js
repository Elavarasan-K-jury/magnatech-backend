const { AuthService, authService } = require('./auth.service')
const { RoleService, roleService } = require('./role.service')
const { PermissionService, permissionService } = require('./permission.service')
const { DepartmentService, departmentService } = require('./department.service')
const { UserService, userService } = require('./user.service')
const { PlantService, plantService } = require('./plant.service')
const { PlantAssignmentService, plantAssignmentService } = require('./plantAssignment.service')

module.exports = { authService, roleService, permissionService, departmentService, userService, plantService, plantAssignmentService, AuthService, RoleService, PermissionService, DepartmentService, UserService, PlantService, PlantAssignmentService }
