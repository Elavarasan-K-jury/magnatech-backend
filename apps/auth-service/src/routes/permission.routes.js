const { Router } = require('express')
const { permissionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePermissionInput, UpdatePermissionInput, CreateModuleSetInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('PERMISSIONS_VIEW'), cacheMiddleware('auth:permissions', 60), permissionController.findAll)
router.post('/', requirePermission('PERMISSIONS_CREATE'), validateZod(CreatePermissionInput), invalidateCache('auth:permissions'), permissionController.create)
router.post('/module', requirePermission('PERMISSIONS_CREATE'), validateZod(CreateModuleSetInput), invalidateCache('auth:permissions'), permissionController.createModuleSet)
router.get('/modules', requirePermission('PERMISSIONS_VIEW'), cacheMiddleware('auth:permissions:modules', 120), permissionController.getModules)
router.get('/modules-with-actions', requirePermission('PERMISSIONS_VIEW'), cacheMiddleware('auth:permissions:modules', 120), permissionController.getModulesWithActions)
router.get('/:id', requirePermission('PERMISSIONS_VIEW'), cacheMiddleware('auth:permissions', 120), permissionController.findById)
router.put('/:id', requirePermission('PERMISSIONS_EDIT'), validateZod(UpdatePermissionInput), invalidateCache('auth:permissions'), permissionController.update)
router.delete('/:id', requirePermission('PERMISSIONS_DELETE'), invalidateCache('auth:permissions'), permissionController.delete)
router.patch('/:id/status', requirePermission('PERMISSIONS_EDIT'), invalidateCache('auth:permissions'), permissionController.toggleStatus)

module.exports = router
