const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialIssueInput, UpdateMaterialIssueInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_ISSUES_VIEW'), cacheMiddleware('material:material-issues', 60), materialController.findAllMaterialIssues)
router.post('/', requirePermission('MATERIAL_ISSUES_CREATE'), validateZod(CreateMaterialIssueInput), invalidateCache('material:material-issues'), invalidateCache('material:stock-register'), materialController.createMaterialIssue)
router.get('/:id', requirePermission('MATERIAL_ISSUES_VIEW'), cacheMiddleware('material:material-issues', 120), materialController.findMaterialIssueById)
router.put('/:id', requirePermission('MATERIAL_ISSUES_EDIT'), validateZod(UpdateMaterialIssueInput), invalidateCache('material:material-issues'), invalidateCache('material:stock-register'), materialController.updateMaterialIssue)
router.delete('/:id', requirePermission('MATERIAL_ISSUES_DELETE'), invalidateCache('material:material-issues'), invalidateCache('material:stock-register'), materialController.deleteMaterialIssue)

module.exports = router
