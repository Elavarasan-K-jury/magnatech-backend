const { userService } = require('../services')
const { sendSuccess, sendPaginated } = require('@aerospace/shared-utils')
const { User } = require('../models')

class UserController {
  async getOptions(_req, res, next) {
    try {
      const users = await User.findAll({
        where: { isActive: true },
        attributes: ['id', 'firstName', 'lastName', 'email', 'employeeCode', 'level'],
        include: [
          { association: 'role', attributes: ['name'] },
          { association: 'department', attributes: ['name'] },
        ],
        order: [['firstName', 'ASC'], ['lastName', 'ASC']],
      })
      sendSuccess(res, users)
    } catch (error) { next(error) }
  }

  async findAll(req, res, next) {
    try {
      const result = await userService.findAll(req.query)
      sendPaginated(res, result.users, { total: result.total, page: result.page, limit: result.limit })
    } catch (error) { next(error) }
  }

  async findById(req, res, next) {
    try { const user = await userService.findById(req.params.id); sendSuccess(res, user) }
    catch (error) { next(error) }
  }

  async create(req, res, next) {
    try { const user = await userService.create(req.body, req.user.id); sendSuccess(res, user, 'User created', 201) }
    catch (error) { next(error) }
  }

  async getPlantAccess(req, res, next) {
    try { sendSuccess(res, await userService.getPlantAccess(req.params.id)) }
    catch (error) { next(error) }
  }

  async updatePlants(req, res, next) {
    try {
      const access = await userService.updatePlants(req.params.id, req.body, req.user.id)
      sendSuccess(res, access, 'User plant assignment updated')
    } catch (error) { next(error) }
  }

  async cancelScheduledPlants(req, res, next) {
    try {
      const access = await userService.cancelScheduledPlants(req.params.id)
      sendSuccess(res, access, 'Scheduled plant transfer cancelled')
    } catch (error) { next(error) }
  }

  async update(req, res, next) {
    try { const user = await userService.update(req.params.id, req.body); sendSuccess(res, user, 'User updated') }
    catch (error) { next(error) }
  }

  async delete(req, res, next) {
    try { await userService.delete(req.params.id); sendSuccess(res, null, 'User deleted') }
    catch (error) { next(error) }
  }

  async toggleStatus(req, res, next) {
    try { const user = await userService.toggleStatus(req.params.id); sendSuccess(res, user, 'User status toggled') }
    catch (error) { next(error) }
  }

  async updateRole(req, res, next) {
    try { const user = await userService.updateRole(req.params.id, req.body.roleId); sendSuccess(res, user, 'User role updated') }
    catch (error) { next(error) }
  }

  async updateDepartment(req, res, next) {
    try { const user = await userService.updateDepartment(req.params.id, req.body.departmentId); sendSuccess(res, user, 'User department updated') }
    catch (error) { next(error) }
  }

  async getPermissions(req, res, next) {
    try { const permissions = await userService.getPermissions(req.params.id); sendSuccess(res, permissions) }
    catch (error) { next(error) }
  }

  async updateUserPermissions(req, res, next) {
    try {
      const payload = req.body.permissionActions || req.body.permissionIds || req.body
      const user = await userService.updateUserPermissions(req.params.id, payload)
      sendSuccess(res, user, 'User permissions updated')
    } catch (error) { next(error) }
  }

  async getPermissionActions(req, res, next) {
    try {
      const result = await userService.getUserPermissionActions(req.params.id)
      sendSuccess(res, result)
    } catch (error) { next(error) }
  }

  async resetPassword(req, res, next) {
    try {
      const user = await userService.resetPassword(req.params.id, req.body.password)
      sendSuccess(res, user, 'Password reset successfully')
    } catch (error) { next(error) }
  }

  async getUpcomingBirthdays(req, res, next) {
    try { const birthdays = await userService.getUpcomingBirthdays(); sendSuccess(res, birthdays) }
    catch (error) { next(error) }
  }

  async updateTheme(req, res, next) {
    try {
      const userId = req.user.id
      const { themeMode, themeColor } = req.body
      const User = require('../models/User')
      await User.update({ themeMode, themeColor }, { where: { id: userId } })
      sendSuccess(res, { themeMode, themeColor }, 'Theme updated')
    } catch (error) { next(error) }
  }
}

module.exports = { UserController, userController: new UserController() }
