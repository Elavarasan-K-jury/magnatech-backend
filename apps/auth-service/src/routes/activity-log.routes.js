const { Router } = require('express')
const { activityLogController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()

router.use(authenticate)
router.get('/', requirePermission('AUDIT_LOGS_VIEW'), activityLogController.list)
router.get('/users', requirePermission('AUDIT_LOGS_VIEW'), activityLogController.users)

module.exports = router
