const healthSchemas = require('./health.schema')
const commonSchemas = require('./common.schema')
const authSchemas = require('./auth.schema')
const departmentSchemas = require('./department.schema')
const roleSchemas = require('./role.schema')
const permissionSchemas = require('./permission.schema')
const userSchemas = require('./user.schema')
const adminSchemas = require('./admin.schema')
const plantSchemas = require('./plant.schema')

module.exports = {
  ...healthSchemas,
  ...commonSchemas,
  ...authSchemas,
  ...departmentSchemas,
  ...roleSchemas,
  ...permissionSchemas,
  ...userSchemas,
  ...adminSchemas,
  ...plantSchemas,
  CreateModuleSetInput: permissionSchemas.CreateModuleSetInput,
}
