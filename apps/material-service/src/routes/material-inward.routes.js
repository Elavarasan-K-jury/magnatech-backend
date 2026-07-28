const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialInwardInput, UpdateMaterialInwardInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_INWARD_VIEW'), materialController.findAllMaterialInward)
router.post('/', requirePermission('MATERIAL_INWARD_CREATE'), validateZod(CreateMaterialInwardInput), materialController.createMaterialInward)
router.get('/:id', requirePermission('MATERIAL_INWARD_VIEW'), materialController.findMaterialInwardById)
router.put('/:id', requirePermission('MATERIAL_INWARD_EDIT'), validateZod(UpdateMaterialInwardInput), materialController.updateMaterialInward)
router.patch('/:id/close', requirePermission('MATERIAL_INWARD_EDIT'), materialController.closeMaterialInward)
router.delete('/:id', requirePermission('MATERIAL_INWARD_DELETE'), materialController.deleteMaterialInward)

module.exports = router
