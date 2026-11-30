const { Router } = require('express')
const { designController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDesignInputReportInput, UpdateDesignInputReportInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DESIGN_INPUT_REPORT_VIEW'), designController.findAllInputReports)
router.post('/', requirePermission('DESIGN_INPUT_REPORT_CREATE'), validateZod(CreateDesignInputReportInput), designController.createInputReport)
router.get('/:id', requirePermission('DESIGN_INPUT_REPORT_VIEW'), designController.findInputReportById)
router.put('/:id', requirePermission('DESIGN_INPUT_REPORT_EDIT'), validateZod(UpdateDesignInputReportInput), designController.updateInputReport)
router.delete('/:id', requirePermission('DESIGN_INPUT_REPORT_DELETE'), designController.deleteInputReport)

module.exports = router
