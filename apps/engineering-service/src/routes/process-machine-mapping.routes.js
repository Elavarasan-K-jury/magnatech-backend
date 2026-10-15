const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateProcessMachineMappingInput, UpdateProcessMachineMappingInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PROCESS_MACHINE_MAPPING_VIEW'), engineeringController.findAllProcessMachineMappings)
router.post('/', requirePermission('ENGINEERING_PROCESS_MACHINE_MAPPING_CREATE'), validateZod(CreateProcessMachineMappingInput), engineeringController.createProcessMachineMapping)
router.get('/options', engineeringController.getProcessMachineMappingOptions)
router.get('/:id', requirePermission('ENGINEERING_PROCESS_MACHINE_MAPPING_VIEW'), engineeringController.findProcessMachineMappingById)
router.put('/:id', requirePermission('ENGINEERING_PROCESS_MACHINE_MAPPING_EDIT'), validateZod(UpdateProcessMachineMappingInput), engineeringController.updateProcessMachineMapping)
router.delete('/:id', requirePermission('ENGINEERING_PROCESS_MACHINE_MAPPING_DELETE'), engineeringController.deleteProcessMachineMapping)

module.exports = router
