const { Router } = require('express')
const { roleController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateRoleInput, UpdateRoleInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('ROLES_VIEW'), cacheMiddleware('auth:roles', 60), roleController.findAll)
router.post('/', requirePermission('ROLES_CREATE'), validateZod(CreateRoleInput), invalidateCache('auth:roles'), roleController.create)
router.get('/options', roleController.getOptions)
router.get('/:id', requirePermission('ROLES_VIEW'), cacheMiddleware('auth:roles', 120), roleController.findById)
router.put('/:id', requirePermission('ROLES_EDIT'), validateZod(UpdateRoleInput), invalidateCache('auth:roles'), roleController.update)
router.delete('/:id', requirePermission('ROLES_DELETE'), invalidateCache('auth:roles'), roleController.delete)
router.patch('/:id/status', requirePermission('ROLES_EDIT'), invalidateCache('auth:roles'), roleController.toggleStatus)

module.exports = router
