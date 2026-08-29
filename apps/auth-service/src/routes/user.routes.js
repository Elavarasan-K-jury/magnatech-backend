const { Router } = require('express')
const { userController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateUserInput, UpdateUserInput, RoleIdInput, DepartmentIdInput, ResetPasswordInput } = require('../schemas')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('USERS_VIEW'), userController.findAll)
router.post('/', requirePermission('USERS_CREATE'), validateZod(CreateUserInput), userController.create)
router.get('/:id', requirePermission('USERS_VIEW'), userController.findById)
router.put('/:id', requirePermission('USERS_EDIT'), validateZod(UpdateUserInput), userController.update)
router.delete('/:id', requirePermission('USERS_DELETE'), userController.delete)
router.patch('/:id/status', requirePermission('USERS_EDIT'), userController.toggleStatus)
router.patch('/:id/role', requirePermission('USERS_EDIT'), validateZod(RoleIdInput), userController.updateRole)
router.patch('/:id/department', requirePermission('USERS_EDIT'), validateZod(DepartmentIdInput), userController.updateDepartment)
router.get('/:id/permissions', requirePermission('USERS_VIEW'), userController.getPermissions)
router.get('/:id/permission-actions', requirePermission('USERS_VIEW'), userController.getPermissionActions)
router.put('/:id/permissions', requirePermission('USERS_EDIT'), userController.updateUserPermissions)
router.patch('/:id/reset-password', requirePermission('USERS_EDIT'), validateZod(ResetPasswordInput), userController.resetPassword)
router.patch('/:id/theme', userController.updateTheme)
router.get('/birthdays/upcoming', userController.getUpcomingBirthdays)

module.exports = router
