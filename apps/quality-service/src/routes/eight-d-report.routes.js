const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateEightDReportInput, UpdateEightDReportInput, UpdateEightDSectionInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/',                    requirePermission('QUALITY_NCR_VIEW'),   qualityController.findAllEightDReports)
router.get('/next-id',             requirePermission('QUALITY_NCR_VIEW'),   qualityController.getNextEightDNumber)
router.post('/',                   requirePermission('QUALITY_NCR_CREATE'), validateZod(CreateEightDReportInput), qualityController.createEightDReport)
router.get('/:id',                 requirePermission('QUALITY_NCR_VIEW'),   qualityController.findEightDReportById)
router.put('/:id',                 requirePermission('QUALITY_NCR_EDIT'),   validateZod(UpdateEightDReportInput), qualityController.updateEightDReport)
router.put('/:id/section',         requirePermission('QUALITY_NCR_EDIT'),   validateZod(UpdateEightDSectionInput), qualityController.updateEightDSection)
router.delete('/:id',              requirePermission('QUALITY_NCR_DELETE'), qualityController.deleteEightDReport)
router.get('/:id/export/excel',    requirePermission('QUALITY_NCR_VIEW'),   qualityController.exportEightDReportExcel)
router.get('/:id/export/pdf',      requirePermission('QUALITY_NCR_VIEW'),   qualityController.exportEightDReportPdf)

module.exports = router
