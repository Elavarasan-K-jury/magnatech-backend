const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialIssueInput, UpdateMaterialIssueInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_ISSUES_VIEW'), materialController.findAllMaterialIssues)
router.post('/', requirePermission('MATERIAL_ISSUES_CREATE'), validateZod(CreateMaterialIssueInput), materialController.createMaterialIssue)
router.get('/:id', requirePermission('MATERIAL_ISSUES_VIEW'), materialController.findMaterialIssueById)
router.put('/:id', requirePermission('MATERIAL_ISSUES_EDIT'), validateZod(UpdateMaterialIssueInput), materialController.updateMaterialIssue)
router.delete('/:id', requirePermission('MATERIAL_ISSUES_DELETE'), materialController.deleteMaterialIssue)

module.exports = router
