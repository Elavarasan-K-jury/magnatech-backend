const { Router } = require('express')
const multer = require('multer')
const { fileController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')
const { MAX_FILE_SIZE_BYTES } = require('../config')

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE_BYTES } })

const router = Router()

router.post('/upload', authenticate, upload.single('file'), fileController.upload)
router.get('/', authenticate, fileController.listFiles)
router.get('/:id', authenticate, fileController.getFile)
router.delete('/:id', authenticate, requirePermission('SYSTEM_ADMIN'), fileController.deleteFile)

module.exports = router
