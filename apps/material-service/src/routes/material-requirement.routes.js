const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialRequirementInput, UpdateMaterialRequirementInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_BOM_VIEW'), materialController.findAllMaterialRequirements)
router.get('/next-mr-id', requirePermission('MATERIAL_REQUIREMENTS_CREATE'), materialController.getNextMrId)
router.post('/', requirePermission('MATERIAL_REQUIREMENTS_CREATE'), validateZod(CreateMaterialRequirementInput), materialController.createMaterialRequirement)
router.post('/bulk', requirePermission('MATERIAL_REQUIREMENTS_CREATE'), materialController.createMaterialRequirements)
router.get('/options', materialController.getMaterialRequirementOptions)
router.get('/:id', requirePermission('ENGINEERING_BOM_VIEW'), materialController.findMaterialRequirementById)
router.put('/:id', requirePermission('MATERIAL_REQUIREMENTS_CREATE'), validateZod(UpdateMaterialRequirementInput), materialController.updateMaterialRequirement)
router.delete('/:id', requirePermission('MATERIAL_REQUIREMENTS_CREATE'), materialController.deleteMaterialRequirement)

module.exports = router