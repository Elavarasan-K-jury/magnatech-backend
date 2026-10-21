const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFAIReportInput, UpdateFAIReportInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_FAI_REPORT_VIEW'), cacheMiddleware('quality:fai-reports', 60), qualityController.findAllFAIReports)
router.get('/next-fai-no', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.getNextFaiNo)
router.get('/bom-index-parts', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.getBomIndexParts)
router.get('/tested-serials', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.getTestedSerials)
router.post('/', requirePermission('QUALITY_FAI_REPORT_CREATE'), validateZod(CreateFAIReportInput), invalidateCache('quality:fai-reports'), qualityController.createFAIReport)
router.get('/:id', requirePermission('QUALITY_FAI_REPORT_VIEW'), cacheMiddleware('quality:fai-reports', 120), qualityController.findFAIReportById)
router.get('/:id/export/excel', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.exportFAIReportExcel)
router.get('/:id/export/pdf', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.exportFAIReportPdf)
router.put('/:id', requirePermission('QUALITY_FAI_REPORT_EDIT'), validateZod(UpdateFAIReportInput), invalidateCache('quality:fai-reports'), qualityController.updateFAIReport)
router.delete('/:id', requirePermission('QUALITY_FAI_REPORT_DELETE'), invalidateCache('quality:fai-reports'), qualityController.deleteFAIReport)

module.exports = router
