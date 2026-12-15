const { authController } = require('./auth.controller')
const { roleController } = require('./role.controller')
const { permissionController } = require('./permission.controller')
const { departmentController } = require('./department.controller')
const { userController } = require('./user.controller')
const { adminController } = require('./admin.controller')
const { plantController } = require('./plant.controller')
const { activityLogController } = require('./activityLog.controller')

module.exports = { authController, roleController, permissionController, departmentController, userController, adminController, plantController, activityLogController }
