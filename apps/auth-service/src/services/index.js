const { AuthService, authService } = require('./auth.service')
const { RoleService, roleService } = require('./role.service')
const { PermissionService, permissionService } = require('./permission.service')
const { DepartmentService, departmentService } = require('./department.service')
const { UserService, userService } = require('./user.service')

module.exports = { authService, roleService, permissionService, departmentService, userService, AuthService, RoleService, PermissionService, DepartmentService, UserService }
