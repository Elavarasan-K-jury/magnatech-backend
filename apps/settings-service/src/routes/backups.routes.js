const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const backupController = require('../controllers/backup.controller')

const router = Router()
router.use(authenticate)

router.get('/config', requirePermission('SETTINGS_BACKUP_VIEW'), backupController.getConfig)
router.put('/config', requirePermission('SETTINGS_BACKUP_MANAGE'), backupController.updateConfig)
router.get('/', requirePermission('SETTINGS_BACKUP_VIEW'), backupController.list)
router.post('/', requirePermission('SETTINGS_BACKUP_MANAGE'), backupController.create)
router.get('/:id/download', requirePermission('SETTINGS_BACKUP_VIEW'), backupController.download)
router.delete('/:id', requirePermission('SETTINGS_BACKUP_MANAGE'), backupController.remove)

module.exports = router
