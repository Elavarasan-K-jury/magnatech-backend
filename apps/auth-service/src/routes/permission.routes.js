const { Router } = require('express')
const { permissionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePermissionInput, UpdatePermissionInput } = require('../schemas')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('PERMISSIONS_VIEW'), permissionController.findAll)
router.post('/', requirePermission('PERMISSIONS_CREATE'), validateZod(CreatePermissionInput), permissionController.create)
router.post('/module', requirePermission('PERMISSIONS_CREATE'), permissionController.createModuleSet)
router.get('/modules', requirePermission('PERMISSIONS_VIEW'), permissionController.getModules)
router.get('/modules-with-actions', requirePermission('PERMISSIONS_VIEW'), permissionController.getModulesWithActions)
router.get('/:id', requirePermission('PERMISSIONS_VIEW'), permissionController.findById)
router.put('/:id', requirePermission('PERMISSIONS_EDIT'), validateZod(UpdatePermissionInput), permissionController.update)
router.delete('/:id', requirePermission('PERMISSIONS_DELETE'), permissionController.delete)
router.patch('/:id/status', requirePermission('PERMISSIONS_EDIT'), permissionController.toggleStatus)

module.exports = router
