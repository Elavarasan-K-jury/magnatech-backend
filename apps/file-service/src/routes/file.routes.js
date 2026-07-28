const { Router } = require('express')
const multer = require('multer')
const { fileController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 } })

const router = Router()

router.post('/upload', authenticate, upload.single('file'), fileController.upload)
router.get('/', authenticate, fileController.listFiles)
router.get('/:id', authenticate, fileController.getFile)
router.delete('/:id', authenticate, requirePermission('SYSTEM_ADMIN'), fileController.deleteFile)

module.exports = router
