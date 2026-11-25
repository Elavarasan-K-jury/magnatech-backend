const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateProjectInput, UpdateProjectInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PROJECT_VIEW'), engineeringController.findAllProjects)
router.post('/', requirePermission('ENGINEERING_PROJECT_CREATE'), validateZod(CreateProjectInput), engineeringController.createProject)
router.get('/:id', requirePermission('ENGINEERING_PROJECT_VIEW'), engineeringController.findProjectById)
router.put('/:id', requirePermission('ENGINEERING_PROJECT_EDIT'), validateZod(UpdateProjectInput), engineeringController.updateProject)
router.delete('/:id', requirePermission('ENGINEERING_PROJECT_DELETE'), engineeringController.deleteProject)

module.exports = router
