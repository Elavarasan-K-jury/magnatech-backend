const { Router } = require('express')
const { departmentController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateDepartmentInput, UpdateDepartmentInput } = require('../schemas')

const router = Router()

router.use(authenticate)

router.get('/', requirePermission('DEPARTMENTS_VIEW'), departmentController.findAll)
router.post('/', requirePermission('DEPARTMENTS_CREATE'), validateZod(CreateDepartmentInput), departmentController.create)
router.get('/:id', requirePermission('DEPARTMENTS_VIEW'), departmentController.findById)
router.put('/:id', requirePermission('DEPARTMENTS_EDIT'), validateZod(UpdateDepartmentInput), departmentController.update)
router.delete('/:id', requirePermission('DEPARTMENTS_DELETE'), departmentController.delete)
router.patch('/:id/status', requirePermission('DEPARTMENTS_EDIT'), departmentController.toggleStatus)

module.exports = router
