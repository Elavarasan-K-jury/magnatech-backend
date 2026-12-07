const { Router } = require('express')
const { designController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDesignOutputDocumentInput, UpdateDesignOutputDocumentInput, DesignOutputDocumentWorkflowInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('DESIGN_OUTPUT_DOCUMENT_VIEW'), designController.findAllOutputDocuments)
router.post('/', requirePermission('DESIGN_OUTPUT_DOCUMENT_CREATE'), validateZod(CreateDesignOutputDocumentInput), designController.createOutputDocument)
router.get('/:id', requirePermission('DESIGN_OUTPUT_DOCUMENT_VIEW'), designController.findOutputDocumentById)
router.put('/:id', requirePermission('DESIGN_OUTPUT_DOCUMENT_EDIT'), validateZod(UpdateDesignOutputDocumentInput), designController.updateOutputDocument)
router.post('/:id/submit', requirePermission('DESIGN_OUTPUT_DOCUMENT_EDIT'), designController.submitOutputDocument)
router.post('/:id/review', requirePermission('DESIGN_OUTPUT_DOCUMENT_REVIEW'), validateZod(DesignOutputDocumentWorkflowInput), designController.reviewOutputDocument)
router.post('/:id/approve', requirePermission('DESIGN_OUTPUT_DOCUMENT_APPROVE'), validateZod(DesignOutputDocumentWorkflowInput), designController.approveOutputDocument)
router.post('/:id/reopen', requirePermission('DESIGN_OUTPUT_DOCUMENT_EDIT'), validateZod(DesignOutputDocumentWorkflowInput), designController.reopenOutputDocument)
router.delete('/:id', requirePermission('DESIGN_OUTPUT_DOCUMENT_DELETE'), designController.deleteOutputDocument)

module.exports = router
