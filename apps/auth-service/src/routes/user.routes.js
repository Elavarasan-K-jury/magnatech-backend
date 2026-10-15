const { Router } = require('express')
const { userController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateUserInput, UpdateUserInput, RoleIdInput, DepartmentIdInput, ResetPasswordInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('USERS_VIEW'), cacheMiddleware('auth:users', 60), userController.findAll)
router.post('/', requirePermission('USERS_CREATE'), validateZod(CreateUserInput), invalidateCache('auth:users'), userController.create)
router.get('/options', userController.getOptions)
router.get('/:id', requirePermission('USERS_VIEW'), cacheMiddleware('auth:users', 120), userController.findById)
router.put('/:id', requirePermission('USERS_EDIT'), validateZod(UpdateUserInput), invalidateCache('auth:users'), userController.update)
router.delete('/:id', requirePermission('USERS_DELETE'), invalidateCache('auth:users'), userController.delete)
router.patch('/:id/status', requirePermission('USERS_EDIT'), invalidateCache('auth:users'), userController.toggleStatus)
router.patch('/:id/role', requirePermission('USERS_EDIT'), validateZod(RoleIdInput), invalidateCache('auth:users'), userController.updateRole)
router.patch('/:id/department', requirePermission('USERS_EDIT'), validateZod(DepartmentIdInput), invalidateCache('auth:users'), userController.updateDepartment)
router.get('/:id/permissions', requirePermission('USERS_VIEW'), cacheMiddleware('auth:users', 120), userController.getPermissions)
router.get('/:id/permission-actions', requirePermission('USERS_VIEW'), cacheMiddleware('auth:users', 120), userController.getPermissionActions)
router.put('/:id/permissions', requirePermission('USERS_EDIT'), invalidateCache('auth:users'), userController.updateUserPermissions)
router.patch('/:id/reset-password', requirePermission('USERS_EDIT'), validateZod(ResetPasswordInput), userController.resetPassword)
router.patch('/:id/theme', invalidateCache('auth:users'), userController.updateTheme)
router.get('/birthdays/upcoming', cacheMiddleware('auth:users:birthdays', 300), userController.getUpcomingBirthdays)

module.exports = router
