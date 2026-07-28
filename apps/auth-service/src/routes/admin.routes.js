const { Router } = require('express')
const { adminController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()

router.get('/storage-config', authenticate, requirePermission('SYSTEM_ADMIN'), adminController.getStorageConfigs)
router.post('/storage-config', authenticate, requirePermission('SYSTEM_ADMIN'), adminController.createStorageConfig)
router.post('/storage-config/test', authenticate, requirePermission('SYSTEM_ADMIN'), adminController.testStorageConfig)
router.patch('/storage-config/:id/toggle', authenticate, requirePermission('SYSTEM_ADMIN'), adminController.toggleStorageConfig)
router.delete('/storage-config/:id', authenticate, requirePermission('SYSTEM_ADMIN'), adminController.deleteStorageConfig)

module.exports = router
