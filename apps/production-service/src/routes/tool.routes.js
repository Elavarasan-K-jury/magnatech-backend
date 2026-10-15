const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateToolInput, UpdateToolInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_TOOL_VIEW'), cacheMiddleware('production:tools', 60), productionController.findAllTools)
router.post('/', requirePermission('PRODUCTION_TOOL_CREATE'), validateZod(CreateToolInput), invalidateCache('production:tools'), productionController.createTool)
router.get('/options', productionController.getToolOptions)
router.get('/:id', requirePermission('PRODUCTION_TOOL_VIEW'), cacheMiddleware('production:tools', 120), productionController.findToolById)
router.put('/:id', requirePermission('PRODUCTION_TOOL_EDIT'), validateZod(UpdateToolInput), invalidateCache('production:tools'), productionController.updateTool)
router.delete('/:id', requirePermission('PRODUCTION_TOOL_DELETE'), invalidateCache('production:tools'), productionController.deleteTool)

module.exports = router
