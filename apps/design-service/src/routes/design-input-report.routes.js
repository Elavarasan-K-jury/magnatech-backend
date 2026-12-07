const { Router } = require('express')
const { designController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDesignInputReportInput, UpdateDesignInputReportInput, DesignInputReportWorkflowInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DESIGN_INPUT_REPORT_VIEW'), designController.findAllInputReports)
router.post('/', requirePermission('DESIGN_INPUT_REPORT_CREATE'), validateZod(CreateDesignInputReportInput), designController.createInputReport)
router.get('/:id', requirePermission('DESIGN_INPUT_REPORT_VIEW'), designController.findInputReportById)
router.put('/:id', requirePermission('DESIGN_INPUT_REPORT_EDIT'), validateZod(UpdateDesignInputReportInput), designController.updateInputReport)
router.post('/:id/submit', requirePermission('DESIGN_INPUT_REPORT_EDIT'), designController.submitInputReport)
router.post('/:id/review', requirePermission('DESIGN_INPUT_REPORT_REVIEW'), validateZod(DesignInputReportWorkflowInput), designController.reviewInputReport)
router.post('/:id/approve', requirePermission('DESIGN_INPUT_REPORT_APPROVE'), validateZod(DesignInputReportWorkflowInput), designController.approveInputReport)
router.post('/:id/reopen', requirePermission('DESIGN_INPUT_REPORT_EDIT'), validateZod(DesignInputReportWorkflowInput), designController.reopenInputReport)
router.delete('/:id', requirePermission('DESIGN_INPUT_REPORT_DELETE'), designController.deleteInputReport)

module.exports = router
