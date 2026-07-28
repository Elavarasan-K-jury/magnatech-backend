const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDimensionReportInput, UpdateDimensionReportInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_DIMENSION_REPORT_VIEW'), qualityController.findAllDimensionReports)
router.post('/', requirePermission('QUALITY_DIMENSION_REPORT_CREATE'), validateZod(CreateDimensionReportInput), qualityController.createDimensionReport)
router.get('/:id', requirePermission('QUALITY_DIMENSION_REPORT_VIEW'), qualityController.findDimensionReportById)
router.put('/:id', requirePermission('QUALITY_DIMENSION_REPORT_EDIT'), validateZod(UpdateDimensionReportInput), qualityController.updateDimensionReport)
router.delete('/:id', requirePermission('QUALITY_DIMENSION_REPORT_DELETE'), qualityController.deleteDimensionReport)

module.exports = router
