const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDimensionReportInput, UpdateDimensionReportInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_DIMENSION_REPORT_VIEW'), cacheMiddleware('quality:dimension-reports', 60), qualityController.findAllDimensionReports)
router.post('/', requirePermission('QUALITY_DIMENSION_REPORT_CREATE'), validateZod(CreateDimensionReportInput), invalidateCache('quality:dimension-reports'), qualityController.createDimensionReport)
router.get('/:id', requirePermission('QUALITY_DIMENSION_REPORT_VIEW'), cacheMiddleware('quality:dimension-reports', 120), qualityController.findDimensionReportById)
router.put('/:id', requirePermission('QUALITY_DIMENSION_REPORT_EDIT'), validateZod(UpdateDimensionReportInput), invalidateCache('quality:dimension-reports'), qualityController.updateDimensionReport)
router.delete('/:id', requirePermission('QUALITY_DIMENSION_REPORT_DELETE'), invalidateCache('quality:dimension-reports'), qualityController.deleteDimensionReport)

module.exports = router
