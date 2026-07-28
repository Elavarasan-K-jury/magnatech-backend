const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_DISPATCH_VIEW'), materialController.findDispatchDetails)

module.exports = router
