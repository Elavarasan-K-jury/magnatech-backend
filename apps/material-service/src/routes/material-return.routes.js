const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialReturnInput, UpdateMaterialReturnInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_RETURNS_VIEW'), materialController.findAllMaterialReturns)
router.post('/', requirePermission('MATERIAL_RETURNS_CREATE'), validateZod(CreateMaterialReturnInput), materialController.createMaterialReturn)
router.get('/:id', requirePermission('MATERIAL_RETURNS_VIEW'), materialController.findMaterialReturnById)
router.put('/:id', requirePermission('MATERIAL_RETURNS_EDIT'), validateZod(UpdateMaterialReturnInput), materialController.updateMaterialReturn)
router.delete('/:id', requirePermission('MATERIAL_RETURNS_DELETE'), materialController.deleteMaterialReturn)

module.exports = router