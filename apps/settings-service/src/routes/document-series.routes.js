const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDocumentSeriesInput, UpdateDocumentSeriesInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')
const { config } = require('../config')

const router = Router()
const CACHE_KEY = 'settings:document-series'

router.get('/internal/:moduleKey', async (req, res, next) => {
  if (!req.headers['x-api-key'] || req.headers['x-api-key'] !== config.internalApiKey) {
    return res.status(401).json({ success: false, message: 'Invalid internal API key' })
  }
  return settingsController.resolveDocumentSeries(req, res, next)
})

router.use(authenticate)
router.get('/', cacheMiddleware(CACHE_KEY, 60), settingsController.findAllDocumentSeries)
router.post('/', requirePermission('SETTINGS_DOCUMENT_SERIES_MANAGE'), validateZod(CreateDocumentSeriesInput), invalidateCache(CACHE_KEY), settingsController.createDocumentSeries)
router.put('/:moduleKey', requirePermission('SETTINGS_DOCUMENT_SERIES_MANAGE'), validateZod(UpdateDocumentSeriesInput), invalidateCache(CACHE_KEY), settingsController.updateDocumentSeries)
router.post('/:moduleKey/reset', requirePermission('SETTINGS_DOCUMENT_SERIES_MANAGE'), invalidateCache(CACHE_KEY), settingsController.resetDocumentSeries)
router.get('/resolve/:moduleKey', settingsController.resolveDocumentSeries)

module.exports = router
