const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFAIReportInput, UpdateFAIReportInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.findAllFAIReports)
router.post('/', requirePermission('QUALITY_FAI_REPORT_CREATE'), validateZod(CreateFAIReportInput), qualityController.createFAIReport)
router.get('/:id', requirePermission('QUALITY_FAI_REPORT_VIEW'), qualityController.findFAIReportById)
router.put('/:id', requirePermission('QUALITY_FAI_REPORT_EDIT'), validateZod(UpdateFAIReportInput), qualityController.updateFAIReport)
router.delete('/:id', requirePermission('QUALITY_FAI_REPORT_DELETE'), qualityController.deleteFAIReport)

module.exports = router
