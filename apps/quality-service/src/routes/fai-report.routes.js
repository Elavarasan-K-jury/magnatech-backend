const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFAIReportInput, UpdateFAIReportInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_FAI_REPORT_VIEW'), cacheMiddleware('quality:fai-reports', 60), qualityController.findAllFAIReports)
router.post('/', requirePermission('QUALITY_FAI_REPORT_CREATE'), validateZod(CreateFAIReportInput), invalidateCache('quality:fai-reports'), qualityController.createFAIReport)
router.get('/:id', requirePermission('QUALITY_FAI_REPORT_VIEW'), cacheMiddleware('quality:fai-reports', 120), qualityController.findFAIReportById)
router.put('/:id', requirePermission('QUALITY_FAI_REPORT_EDIT'), validateZod(UpdateFAIReportInput), invalidateCache('quality:fai-reports'), qualityController.updateFAIReport)
router.delete('/:id', requirePermission('QUALITY_FAI_REPORT_DELETE'), invalidateCache('quality:fai-reports'), qualityController.deleteFAIReport)

module.exports = router
