const { Router } = require('express')
const { invalidateCache } = require('@aerospace/shared-utils')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSubAssemblyInput, UpdateSubAssemblyInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_SUB_ASSY_VIEW'), engineeringController.findAllSubAssemblies)
router.post('/', requirePermission('ENGINEERING_SUB_ASSY_CREATE'), validateZod(CreateSubAssemblyInput), invalidateCache('engineering:boms'), engineeringController.createSubAssembly)
router.get('/options', engineeringController.getSubAssemblyOptions)
router.get('/:id', requirePermission('ENGINEERING_SUB_ASSY_VIEW'), engineeringController.findSubAssemblyById)
router.put('/:id', requirePermission('ENGINEERING_SUB_ASSY_EDIT'), validateZod(UpdateSubAssemblyInput), invalidateCache('engineering:boms'), engineeringController.updateSubAssembly)
router.post('/:id/activate', requirePermission('ENGINEERING_SUB_ASSY_EDIT'), invalidateCache('engineering:boms'), engineeringController.activateSubAssemblyRevision)
router.delete('/:id', requirePermission('ENGINEERING_SUB_ASSY_DELETE'), invalidateCache('engineering:boms'), engineeringController.deleteSubAssembly)

module.exports = router
