const { Router } = require('express')
const { roleController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateRoleInput, UpdateRoleInput } = require('../schemas')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('ROLES_VIEW'), roleController.findAll)
router.post('/', requirePermission('ROLES_CREATE'), validateZod(CreateRoleInput), roleController.create)
router.get('/:id', requirePermission('ROLES_VIEW'), roleController.findById)
router.put('/:id', requirePermission('ROLES_EDIT'), validateZod(UpdateRoleInput), roleController.update)
router.delete('/:id', requirePermission('ROLES_DELETE'), roleController.delete)
router.patch('/:id/status', requirePermission('ROLES_EDIT'), roleController.toggleStatus)

module.exports = router
