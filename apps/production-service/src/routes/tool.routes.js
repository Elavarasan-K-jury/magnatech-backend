const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateToolInput, UpdateToolInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_TOOL_VIEW'), productionController.findAllTools)
router.post('/', requirePermission('PRODUCTION_TOOL_CREATE'), validateZod(CreateToolInput), productionController.createTool)
router.get('/:id', requirePermission('PRODUCTION_TOOL_VIEW'), productionController.findToolById)
router.put('/:id', requirePermission('PRODUCTION_TOOL_EDIT'), validateZod(UpdateToolInput), productionController.updateTool)
router.delete('/:id', requirePermission('PRODUCTION_TOOL_DELETE'), productionController.deleteTool)

module.exports = router
