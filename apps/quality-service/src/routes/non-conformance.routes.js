const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateNonConformanceReportInput, UpdateNonConformanceReportInput, CreateCAPARecordInput, UpdateCAPARecordInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_NCR_VIEW'), qualityController.findAllNonConformanceReports)
router.get('/next-id', requirePermission('QUALITY_NCR_VIEW'), qualityController.getNextNCRNumber)
router.post('/', requirePermission('QUALITY_NCR_CREATE'), validateZod(CreateNonConformanceReportInput), qualityController.createNonConformanceReport)
router.get('/:id', requirePermission('QUALITY_NCR_VIEW'), qualityController.findNonConformanceReportById)
router.put('/:id', requirePermission('QUALITY_NCR_EDIT'), validateZod(UpdateNonConformanceReportInput), qualityController.updateNonConformanceReport)
router.delete('/:id', requirePermission('QUALITY_NCR_DELETE'), qualityController.deleteNonConformanceReport)

// CAPA endpoints
router.post('/:id/capa', requirePermission('QUALITY_NCR_EDIT'), validateZod(CreateCAPARecordInput), qualityController.addCAPARecord)
router.put('/:id/capa/:capaId', requirePermission('QUALITY_NCR_EDIT'), validateZod(UpdateCAPARecordInput), qualityController.updateCAPARecord)

module.exports = router
